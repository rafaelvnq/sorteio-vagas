export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm flex flex-col gap-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Sorteio de Vagas
        </h1>
        <p className="text-lg leading-8 text-slate-600 max-w-2xl">
          Sistema auditável e transparente para alocação de vagas de garagem em condomínios.
        </p>
        <div className="flex gap-4 mt-4">
          <a
            href="/login"
            className="rounded-md bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-all"
          >
            Acesso do Morador
          </a>
          <a
            href="/admin/login"
            className="rounded-md bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50 transition-all"
          >
            Área do Administrador
          </a>
        </div>
      </div>
    </main>
  );
}
