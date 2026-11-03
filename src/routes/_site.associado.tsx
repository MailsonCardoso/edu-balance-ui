import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LogIn, Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { loginAssociado } from "@/lib/api/associado";

export const Route = createFileRoute("/_site/associado")({
  component: Associado,
});

function erroAmigavel(err: unknown): string {
  const fallback = "Não foi possível concluir a ação. Tente novamente.";
  if (!axios.isAxiosError(err)) return fallback;

  const data = err.response?.data as
    | { message?: string; errors?: Record<string, string[]> }
    | undefined;

  if (err.response?.status === 401) {
    return "E-mail ou senha inválidos. Verifique e tente novamente.";
  }

  const primeiroErro = data?.errors
    ? Object.values(data.errors)
        .flat()
        .find((msg) => typeof msg === "string")
    : undefined;

  const msg = primeiroErro ?? data?.message;
  if (!msg) return fallback;

  const traducoes: Record<string, string> = {
    "The password field is required.": "Informe seu CPF (senha de acesso) para entrar.",
    "The email field is required.": "Informe seu e-mail para entrar.",
    "The email must be a valid email address.": "Informe um e-mail válido.",
    "The nome field is required.": "Informe seu nome completo.",
    "The cpf field is required.": "Informe seu CPF.",
    "The cpf field must be 11 characters.": "O CPF deve conter 11 números.",
    "The cpf has already been taken.": "Este CPF já está cadastrado.",
    "The email has already been taken.": "Este e-mail já está cadastrado.",
    "The telefone field is required.": "Informe seu telefone.",
    "The password must be at least 6 characters.": "A senha deve ter pelo menos 6 caracteres.",
  };

  return traducoes[msg] ?? fallback;
}

function Associado() {
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem("associado_token")) {
      navigate({ to: "/associado/painel", replace: true });
    }
  }, [navigate]);

  return (
    <div className="min-h-[100dvh] bg-[#F4F6F9] lg:flex lg:flex-row">
      {/* Mobile — experiência de app */}
      <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-white lg:hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(214,40,40,0.14),transparent)]" />
          <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_1px_1px,#f5dddd_1px,transparent_0)] [background-size:22px_22px]" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#fdf1f1] to-transparent" />
        </div>

        <div className="relative pt-[max(0.4rem,env(safe-area-inset-top))] text-center text-[9px] font-semibold uppercase tracking-[0.2em] text-gray-300">
          v{__APP_VERSION__}
        </div>

        <header className="relative flex items-center justify-between px-5 pt-1">
          <div className="flex items-center gap-2.5">
            <img
              src="/logotipo.jpeg"
              alt="Brasão APA CMCB XII"
              className="size-9 rounded-full object-cover ring-1 ring-black/5"
            />
            <div className="leading-tight">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-800">
                APA CMCB XII
              </p>
              <p className="text-[9px] font-medium text-gray-400">Associação de Pais e Amigos</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#fbe9e9] px-2.5 py-1 text-[10px] font-semibold text-[#D62828]">
            <ShieldCheck className="size-3" />
            Seguro
          </span>
        </header>

        <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-6">
          <img
            src="/logotipo.jpeg"
            alt="Brasão APA CMCB XII"
            className="size-28 rounded-full border-4 border-white object-cover shadow-[0_24px_45px_-18px_rgba(214,40,40,0.55)] ring-1 ring-black/5"
          />
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-gray-900">
            Portal do Associado
          </h1>
          <p className="mt-1 text-center text-[13px] text-gray-500">
            Entre com seu e-mail e CPF para continuar
          </p>

          <div className="mt-6 w-full max-w-sm">
            <AssociadoLogin />
          </div>
        </main>

        <footer className="relative px-6 pb-[max(1.1rem,env(safe-area-inset-bottom))] text-center">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-gray-400">
            <Lock className="size-3" />
            Ambiente seguro · dados criptografados
          </div>
        </footer>
      </div>

      {/* Desktop — layout institucional */}
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#8B0000] via-[#B01010] to-[#D62828] p-12 text-white lg:flex">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:32px_32px]" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <img
              src="/logotipo.jpeg"
              alt="APA CMCB XII"
              className="size-12 rounded-full border-2 border-white/60 bg-white object-cover p-0.5"
            />
            <div>
              <p className="text-sm font-semibold leading-tight">APA CMCB XII</p>
              <p className="text-[11px] text-white/60">Associação de Pais e Amigos</p>
            </div>
          </div>

          <h1 className="mt-14 max-w-md text-4xl font-bold leading-tight">
            Acompanhe a vida escolar do seu filho na palma da mão.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/70">
            Cotas, pagamentos via PIX, histórico e benefícios do sócio em um só lugar.
          </p>

          <ul className="mt-10 space-y-3 text-sm text-white/80">
            {[
              "Pagamento com PIX em 1 toque",
              "Histórico completo por ano",
              "Ambiente seguro e criptografado",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="grid size-6 place-items-center rounded-full bg-white/15">
                  <CheckCircle2 className="size-3.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-white/60">
          <ShieldCheck className="size-4" />
          Ambiente Criptografado e Seguro
        </div>
      </aside>

      <main className="relative hidden flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8 lg:flex lg:p-12">
        <span className="absolute right-6 top-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-300">
          v{__APP_VERSION__}
        </span>
        <div className="w-full max-w-sm animate-fade-up">
          <div className="flex flex-col items-center text-center">
            <img
              src="/logotipo.jpeg"
              alt="Brasão APA CMCB XII"
              className="size-20 rounded-full border-[3px] border-[#D62828] bg-white object-cover p-1 shadow-[0_12px_30px_-12px_rgba(214,40,40,0.55)] lg:size-16"
            />
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Portal do Associado</h1>
            <p className="mt-1 text-sm text-gray-500">
              Entre para acessar suas cotas e benefícios.
            </p>
          </div>

          <div className="mt-6">
            <AssociadoLogin />
          </div>
        </div>
      </main>
    </div>
  );
}

function AssociadoLogin() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleLogin = async () => {
    if (loading) return;

    const email = emailRef.current?.value.trim() ?? "";
    const password = (passwordRef.current?.value ?? "").replace(/\D/g, "");

    if (!email) {
      toast.error("Informe seu e-mail para entrar.");
      return;
    }
    if (!password) {
      toast.error("Informe seu CPF (senha de acesso) para entrar.");
      return;
    }

    setLoading(true);

    try {
      const res = await loginAssociado(email, password);

      if (res.success && res.token) {
        localStorage.setItem("associado_token", res.token);
        localStorage.setItem("associado_data", JSON.stringify(res.associado));
        toast.success(res.message);
        window.location.href = "/associado/painel";
      }
    } catch (err) {
      console.error("Erro no login do associado:", err);
      toast.error(erroAmigavel(err));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin();
  };

  return (
    <form onSubmit={onSubmit} className="w-full space-y-3.5">
      <div className="space-y-1.5">
        <label
          htmlFor="associado-email"
          className="text-[11px] font-semibold uppercase tracking-wide text-gray-500"
        >
          Usuário
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#D62828]/55" />
          <input
            id="associado-email"
            ref={emailRef}
            type="email"
            inputMode="email"
            autoComplete="email"
            enterKeyHint="next"
            placeholder="E-mail ou CPF"
            className="h-14 w-full rounded-2xl border border-gray-100 bg-gray-50/80 pl-12 pr-4 text-[15px] text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#D62828] focus:bg-white focus:ring-4 focus:ring-[#D62828]/10"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="associado-senha"
          className="text-[11px] font-semibold uppercase tracking-wide text-gray-500"
        >
          Senha
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#D62828]/55" />
          <input
            id="associado-senha"
            ref={passwordRef}
            type={showPassword ? "text" : "password"}
            inputMode="numeric"
            autoComplete="current-password"
            enterKeyHint="go"
            placeholder="Seu CPF (apenas números)"
            className="h-14 w-full rounded-2xl border border-gray-100 bg-gray-50/80 pl-12 pr-12 text-[15px] text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#D62828] focus:bg-white focus:ring-4 focus:ring-[#D62828]/10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-gray-400 transition-colors hover:bg-[#fbe9e9] hover:text-[#D62828]"
          >
            {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#D62828] text-[15px] font-bold text-white shadow-[0_18px_35px_-15px_rgba(214,40,40,0.8)] transition-all hover:bg-[#b91f1f] active:scale-[0.98] disabled:opacity-60"
      >
        {loading ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />}
        {loading ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
