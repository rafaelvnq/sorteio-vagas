"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { SvgMap } from "@/components/vagas/svg-map";
import { Loader2, Play, Zap, RotateCcw, AlertCircle } from "lucide-react";
import { getLiveDrawAdminDataAction, executeDrawingAction, rollbackDrawingAction } from "@/app/actions/admin";
import { toast } from "sonner";
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface DrawLog {
  id: string;
  timestamp: Date;
  auditId: string;
  message: string;
  type: "info" | "success" | "warning";
}

export default function SorteioAoVivoPage() {
  const supabase = createClient();
  const [spots, setSpots] = useState<any[]>([]);
  const [logs, setLogs] = useState<DrawLog[]>([]);
  const [occupiedSpots, setOccupiedSpots] = useState<string[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Admin Controls State
  const [isAdmin, setIsAdmin] = useState(false);
  const [towers, setTowers] = useState<{ id: string, name: string, unitCount: number, spotCount: number }[]>([]);
  const [selectedTower, setSelectedTower] = useState<string>("all");
  const [seed, setSeed] = useState<string>("");
  const [isExecuting, setIsExecuting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isReverting, setIsReverting] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
        const adminData = await getLiveDrawAdminDataAction();
        if (adminData.isAdmin) {
            setIsAdmin(true);
            setTowers(adminData.towers);
        }
    };
    checkAdmin();
  }, []);

  useEffect(() => {
    const fetchSpots = async () => {
        const { data } = await supabase.from('spots').select('id, spot_number, type').limit(100);
        if (data) {
            setSpots(data.map(s => ({
                id: s.id,
                number: s.spot_number,
                type: s.type,
                status: "Livre"
            })));
        }
    };
    fetchSpots();
  }, []);

  // Auto-scroll the terminal to the latest log
  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  useEffect(() => {
    // 1. Subscribe to the Supabase Realtime Channel
    // In production, the channel name would be dynamic (e.g., drawing-tower_id)
    const channel = supabase.channel("drawing-live");

    channel
      .on(
        "broadcast",
        { event: "drawing_result" },
        (payload) => {
          const { results, metaLogs } = payload.payload;
          setIsDrawing(true);
          
          const STEP_DELAY = 600;
          const simEvents: any[] = [];

          // 1. Add System/Meta logs
          if (metaLogs) {
              metaLogs.forEach((m: string) => {
                  simEvents.push({ type: 'info', auditId: 'SYSTEM', message: m });
              });
          }

          // 2. Add Decision logs for each unit
          results.forEach((res: any) => {
              // Add all individual steps of the decision process
              res.decisionLog.forEach((step: string) => {
                  simEvents.push({ type: 'info', auditId: res.auditId, message: step });
              });
              
              // Add the final allocation success message
              simEvents.push({ 
                  type: 'success', 
                  auditId: res.auditId, 
                  spotId: res.spotId, // To update occupiedSpots
                  message: `Vaga #${res.spotNumber} alocada (${
                    res.round === 1 ? "Rodada 1: PCD" :
                    res.round === 2 ? "Rodada 2: Idosos" :
                    res.round === 3 ? "Rodada 3: Geral" :
                    "Rodada 4: Sobressalentes / não escolhidos"
                  })`
              });
          });

          // 3. Sequential Execution
          simEvents.forEach((ev, idx) => {
              setTimeout(() => {
                  setLogs(curr => [...curr, {
                      id: crypto.randomUUID(),
                      timestamp: new Date(),
                      auditId: ev.auditId || "UNID",
                      message: ev.message,
                      type: ev.type
                  }]);

                  if (ev.spotId) {
                      setOccupiedSpots(curr => [...curr, ev.spotId]);
                  }

                  if (idx === simEvents.length - 1) {
                      setIsDrawing(false);
                      setLogs(curr => [...curr, {
                          id: crypto.randomUUID(),
                          timestamp: new Date(),
                          auditId: "SYSTEM",
                          message: "Sorteio finalizado. Resultados salvos para auditoria.",
                          type: "info"
                      }]);
                  }
              }, STEP_DELAY * idx);
          });
        }
      )
      .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
              console.log("Connected to Realtime Live Draw Channel");
              // Mock initial connection message
              setLogs([{
                  id: "init",
                  timestamp: new Date(),
                  auditId: "SYSTEM",
                  message: "Conectado ao servidor de sorteio ao vivo. Aguardando o Administrador iniciar...",
                  type: "info"
              }]);
          }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

    const mapSpots = useMemo(() => {
        return spots.map(spot => ({
            ...spot,
            status: occupiedSpots.includes(spot.id) ? "Ocupada" : "Livre"
        }));
    }, [spots, occupiedSpots]);

  const handleExecute = async () => {
      // 1. Validation Pre-check
      const towersToProcess = selectedTower === "all" ? towers : towers.filter(t => t.id === selectedTower);
      
      const missingData = towersToProcess.filter(t => t.unitCount === 0 || t.spotCount === 0);
      if (missingData.length > 0) {
          const names = missingData.map(t => t.name).join(", ");
          setValidationError(`Erro de Dados: As torres [${names}] não possuem moradores ou vagas cadastrados. Impossível iniciar sorteio.`);
          return;
      }

      const insufficientSpots = towersToProcess.filter(t => t.spotCount < t.unitCount);
      if (insufficientSpots.length > 0) {
          const names = insufficientSpots.map(t => t.name).join(", ");
          setValidationError(`Erro de Proporção: As torres [${names}] possuem mais moradores do que vagas. Verifique o cadastro antes de prosseguir.`);
          return;
      }

      setIsExecuting(true);
      if (selectedTower === "all") {
          let hasError = false;
          for (const tower of towers) {
              toast.info(`Iniciando sorteio para: ${tower.name}...`);
              const res = await executeDrawingAction(tower.id, seed);
              if (!res.success) {
                  toast.error(`Erro no sorteio da ${tower.name}: ${res.message}`);
                  hasError = true;
              } else {
                  // Small delay to allow visual separation if we had real sequential animations
                  await new Promise(r => setTimeout(r, 1000));
              }
          }
          if (!hasError) toast.success("Sorteio Geral finalizado com sucesso!");
      } else {
          toast.info("Iniciando sorteio da torre selecionada...");
          const res = await executeDrawingAction(selectedTower, seed);
          if (res.success) {
              toast.success(res.message);
          } else {
              toast.error(res.message);
          }
      }
      setIsExecuting(false);
  };

  const handleRollback = async () => {
      setIsReverting(false);
      setIsExecuting(true);
      toast.info("Revertendo sorteio...");
      const res = await rollbackDrawingAction(selectedTower);
      if (res.success) {
          toast.success(res.message);
          // Adiciona log de reversão
          setLogs(curr => [...curr, {
              id: crypto.randomUUID(),
              timestamp: new Date(),
              auditId: "SYSTEM",
              message: res.message,
              type: "warning"
          }]);
      } else {
          toast.error(res.message);
      }
      setIsExecuting(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 p-4 md:p-8 flex flex-col gap-6 text-slate-100 font-mono">
      <header className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
             <span className="relative flex h-3 w-3">
              {isDrawing && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isDrawing ? 'bg-red-500' : 'bg-slate-500'}`}></span>
            </span>
             Simulação Ao Vivo - Sorteio de Vagas
          </h1>
          <p className="text-sm text-slate-400 mt-1">Sincronização via Supabase Realtime</p>
        </div>

        {/* Admin Execution Controls */}
        {isAdmin && (
            <div className="flex items-center gap-3 bg-slate-800/50 p-2 rounded-xl border border-slate-700">
                <Select value={selectedTower} onValueChange={setSelectedTower} disabled={isExecuting}>
                    <SelectTrigger className="w-48 h-10 bg-slate-900 border-slate-700 text-slate-200">
                        <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent className="border-slate-700 bg-slate-800 text-slate-200">
                        <SelectItem value="all" className="font-bold text-amber-500">Sorteio Geral (Todas)</SelectItem>
                        {towers.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Input 
                    placeholder="SEED da Loteria (opcional)"
                    value={seed}
                    onChange={(e) => setSeed(e.target.value)}
                    disabled={isExecuting}
                    className="w-48 h-10 bg-slate-900 border-slate-700 text-slate-200"
                />

                <Button 
                    disabled={isExecuting || isDrawing}
                    variant="outline"
                    size="sm"
                    onClick={() => setIsReverting(true)}
                    className="h-10 px-4 border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600 font-bold transition-all shadow-sm"
                >
                    <RotateCcw className="w-4 h-4 mr-2" /> 
                    Reverter Sorteio
                </Button>

                <Button 
                    onClick={handleExecute} 

                    disabled={isExecuting || isDrawing}
                    size="sm"
                    className="h-10 px-4 bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-lg shadow-red-900/20"
                >
                    {isExecuting || isDrawing ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Rodando Algoritmo...</>
                    ) : (
                        <><Zap className="w-4 h-4 mr-2" /> Executar Oficial</>
                    )}
                </Button>
            </div>
        )}
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start flex-1 h-full min-h-[600px]">
        {/* Terminal Log View */}
        <section className="bg-black/50 border border-slate-800 rounded-xl p-4 h-[600px] flex flex-col w-full shadow-2xl overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-8 bg-slate-800 flex items-center px-4 gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-xs text-slate-400 ml-2 font-sans">terminal-auditoria.log</span>
            </div>
            
            <div 
                ref={scrollRef}
                className="mt-8 flex-1 overflow-y-auto space-y-2 pr-2 text-sm"
            >
                {logs.map((log) => (
                    <div key={log.id} className="flex gap-4">
                        <span className="text-slate-500 flex-shrink-0">[{log.timestamp.toLocaleTimeString('pt-BR')}]</span>
                        <span className={`font-bold flex-shrink-0 w-16
                            ${log.auditId === 'SYSTEM' ? 'text-amber-500' : 'text-blue-400'}
                        `}>
                            {log.auditId}
                        </span>
                        <span className={`
                            ${log.type === 'success' ? 'text-emerald-400' : ''}
                            ${log.type === 'warning' ? 'text-amber-400' : ''}
                            ${log.type === 'info' ? 'text-slate-300' : ''}
                        `}>
                            {log.message}
                        </span>
                    </div>
                ))}
                {isDrawing && (
                    <div className="flex gap-4 items-center text-slate-500 mt-4 animate-pulse">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Processando próxima unidade...</span>
                    </div>
                )}
            </div>
        </section>

        {/* Live SVG Map View */}
        <section className="h-[600px] flex flex-col gap-3">
            <div className="flex justify-between items-center text-slate-300 bg-slate-800 rounded-t-xl px-4 py-2 border border-slate-700">
                <h2 className="text-sm font-semibold font-sans">Ocupação do Estacionamento</h2>
                <div className="flex gap-3 text-xs">
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500"/> Livre</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400"/> Ocupada</span>
                </div>
            </div>
            <div className="flex-1 bg-white rounded-b-xl overflow-hidden border-x border-b border-slate-700 pointer-events-none">
                {/* Re-using the SvgMap but disabling interactions via CSS wrapper pointer-events-none */}
                <SvgMap
                    availableSpots={mapSpots}
                    selectedSpotIds={[]}
                    onSpotSelect={() => {}} 
                />
            </div>
        </section>
      </main>

      {/* Validation Error Dialog */}
      <AlertDialog open={!!validationError} onOpenChange={() => setValidationError(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Ação Bloqueada
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-300 pt-2">
              {validationError}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setValidationError(null)} className="bg-slate-700 hover:bg-slate-600">
              Entendi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Revert Confirmation Dialog */}
      <AlertDialog open={isReverting} onOpenChange={setIsReverting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza absoluta?</AlertDialogTitle>
            <AlertDialogDescription>
                Esta ação irá deletar todos os resultados de sorteio e relatórios de auditoria gerados até agora. 
                Use apenas para testes ou antes do sorteio oficial.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRollback} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Sim, Reverter Tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
