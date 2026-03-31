"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  ChevronDown, 
  ChevronRight, 
  User, 
  Settings, 
  Activity, 
  LayoutDashboard, 
  FileText,
  PieChart,
  LogOut,
  Building2,
  Users,
  LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SessionPayload } from "@/lib/auth/session";

interface SidebarProps {
  session: SessionPayload;
}

export function Sidebar({ session }: SidebarProps) {
  const pathname = usePathname();
  const [moradorOpen, setMoradorOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(true);

  const isActive = (path: string) => pathname === path;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      {/* Logo / Header */}
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-3 text-blue-600">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
            <PieChart size={20} />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">SorteioVagas</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Main Links */}
        <div className="space-y-1">
          <Link 
            href="/dashboard"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive("/dashboard") 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <PieChart size={18} />
            Início
          </Link>
        </div>

        {/* Unidade Info (Always visible for residents) */}
        {session.role === 'resident' && (
          <div className="px-2 py-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <User size={20} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Unidade</span>
              <span className="text-sm font-semibold text-slate-900">Apto {session.apartmentNumber}</span>
            </div>
          </div>
        )}

        {/* --- MORADOR SECTION --- */}
        <div className="space-y-1">
          <button 
            onClick={() => setMoradorOpen(!moradorOpen)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-600 uppercase tracking-widest hover:text-slate-600 transition-colors"
          >
            <span>Morador</span>
            {moradorOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          
          {moradorOpen && (
            <div className="space-y-1 mt-1">
              <Link 
                href="/morador/preferencias"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/morador/preferencias") 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <LayoutDashboard size={18} />
                Cadastrar Preferências
              </Link>
              <Link 
                href="/morador/lista-unidades"
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive("/morador/lista-unidades") 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <Users size={18} />
                Lista Geral
              </Link>
            </div>
          )}
        </div>

        {/* --- EVENTO SECTION --- */}
        <div className="space-y-1">
          <span className="px-3 py-2 text-xs font-bold text-slate-600 uppercase tracking-widest block">Sorteio</span>
          <Link 
            href="/sorteio-ao-vivo"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive("/sorteio-ao-vivo") 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <Activity size={18} />
            Acompanhar Ao Vivo
          </Link>
          <Link 
            href="/auditoria"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive("/auditoria") 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <FileText size={18} />
            Portal de Auditoria
          </Link>
        </div>

        {/* --- ADMIN SECTION --- */}
        {session.role === 'admin' && (
          <div className="space-y-1 pt-4 border-t border-slate-100">
              <button 
                 onClick={() => setAdminOpen(!adminOpen)}
                 className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-amber-600 uppercase tracking-widest hover:text-amber-700 transition-colors"
               >
                 <span>Gestão do Condomínio</span>
                 {adminOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
               </button>

              {adminOpen && (
                <div className="space-y-1 mt-1">
                  <Link 
                    href="/admin/dashboard"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive("/admin/dashboard") 
                        ? "bg-amber-50 text-amber-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Settings size={18} />
                    Painel de Controle
                  </Link>
                  <Link 
                    href="/admin/condominio"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive("/admin/condominio") 
                        ? "bg-amber-50 text-amber-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Building2 size={18} />
                    Cadastro do Condomínio
                  </Link>
                  <Link 
                    href="/admin/unidades"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive("/admin/unidades") 
                        ? "bg-amber-50 text-amber-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Users size={18} />
                    Cadastro das Unidades
                  </Link>
                  <Link 
                    href="/admin/vagas"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive("/admin/vagas") 
                        ? "bg-amber-50 text-amber-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <LayoutGrid size={18} />
                    Cadastro de Vagas
                  </Link>
                  <Link 
                    href="/admin/configuracoes"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive("/admin/configuracoes") 
                        ? "bg-amber-50 text-amber-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Settings size={18} />
                    Configurações do Sorteio
                  </Link>
                </div>
              )}
          </div>
        )}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-slate-100">
          <Link 
            href="/api/auth/logout"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors w-full"
          >
            <LogOut size={18} />
            Sair do Sistema
          </Link>
      </div>
    </aside>
  );
}
