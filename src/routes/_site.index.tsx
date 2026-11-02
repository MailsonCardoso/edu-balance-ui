import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FileText } from "lucide-react";
import { fetchNoticiasPublicas } from "@/lib/api/noticias";
import { imageUrl } from "@/lib/format";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_site/")({
  component: SiteHome,
});

const slides = [
  {
    title: "Bem-vindos à nova gestão da APA CMCB XII",
    subtitle: "Transparência e Compromisso com a educação dos nossos filhos",
  },
  {
    title: "Prestação de Contas em Tempo Real",
    subtitle: "Acompanhe nosso trabalho e fiscalize cada recurso aplicado",
  },
  {
    title: "Próxima Assembleia Geral",
    subtitle: "Participe das decisões e fortaleça nossa associação",
  },
];

interface NewsItem {
  id?: number;
  title: string;
  summary: string | null;
  content?: string | null;
  published_at: string | null;
  image: string | null;
  category: string;
}

const fallbackNews: NewsItem[] = [
  {
    title: "Nova diretoria toma posse e inicia processo de regularização",
    summary:
      "A nova gestão da APA CMCB XII iniciou os trabalhos com foco em transparência, reconstrução institucional e regularização documental.",
    published_at: "10 Jun 2026",
    image: null,
    category: "Comunicados",
  },
  {
    title: "Prestação de contas do primeiro trimestre disponível",
    summary:
      "Balancete referente ao período de janeiro a março já está disponível no Portal da Transparência para consulta dos associados.",
    published_at: "05 Jun 2026",
    image: null,
    category: "Transparência",
  },
  {
    title: "Assembleia Geral convocada para o dia 30 de julho",
    summary:
      "Edital de convocação foi publicado. Pauta inclui eleição da diretoria definitiva e aprovação do estatuto.",
    published_at: "01 Jun 2026",
    image: null,
    category: "Eventos",
  },
  {
    title: "Campanha de regularização de associados",
    summary:
      "Associados com contribuições pendentes podem regularizar sua situação com condições especiais até o fim do mês.",
    published_at: "28 Mai 2026",
    image: null,
    category: "Comunicados",
  },
];

function SiteHome() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  const { data: apiNews } = useQuery({
    queryKey: ["noticias-publicas"],
    queryFn: fetchNoticiasPublicas,
    staleTime: 60000,
  });

  const news: NewsItem[] = apiNews && apiNews.length > 0 ? apiNews.slice(0, 4) : fallbackNews;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((s) => (s + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <section className="relative bg-[#D62828] min-h-[80vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:32px_32px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#D62828] via-[#D62828]/95 to-transparent" />
        <div className="relative container-page py-20 lg:py-32 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium mb-6">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                APA CMCB XII — Nova Gestão
              </div>

              <div className="relative overflow-hidden min-h-[180px]">
                {slides.map((slide, i) => (
                  <div
                    key={i}
                    className={`transition-all duration-700 ${
                      i === currentSlide
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-4 absolute inset-0"
                    }`}
                  >
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
                      {slide.title}
                    </h1>
                    <p className="mt-4 text-lg text-white/70 max-w-lg">{slide.subtitle}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 mt-8">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === currentSlide
                        ? "w-8 bg-emerald-400"
                        : "w-2 bg-white/30 hover:bg-white/50"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-center lg:justify-end order-first lg:order-none">
              <div className="bg-white rounded-2xl p-4 shadow-xl max-w-[280px] sm:max-w-xs">
                <img
                  src="/logotipo.jpeg"
                  alt="Logotipo da APA CMCB XII"
                  className="w-full h-auto rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-page">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-2xl lg:text-3xl font-bold text-[#D62828]">Últimas Notícias</h2>
              <p className="text-gray-500 mt-1">Acompanhe as novidades da associação</p>
            </div>
            <Link
              to="/noticias"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-[#D62828] hover:underline"
            >
              Ver todas <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {news.map((item) => (
              <div
                key={item.title}
                onClick={() => setSelectedNews(item)}
                className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="w-full aspect-square bg-gradient-to-br from-[#D62828]/5 to-gray-100 flex items-center justify-center overflow-hidden">
                  {item.image ? (
                    <img
                      src={imageUrl(item.image)}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="size-10 text-[#D62828]/20" />
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-[#D62828] bg-[#D62828]/5 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    <span className="text-sm text-gray-400">{item.published_at}</span>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-[#D62828] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed line-clamp-2">
                    {item.summary ?? item.content}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 text-center sm:hidden">
            <Link
              to="/noticias"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#D62828]"
            >
              Ver todas <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-gradient-to-br from-[#D62828] to-[#D62828]/95 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl lg:text-3xl font-bold">Ainda não é sócio?</h2>
          <p className="mt-4 text-white/70 max-w-2xl mx-auto text-lg">
            Regularize sua situação e fortaleça a educação do seu filho. Sua participação faz a
            diferença.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            <Link
              to="/associado"
              className="inline-flex items-center gap-2 h-12 px-8 rounded-lg bg-white text-[#D62828] border border-white/40 font-medium hover:bg-white/90 transition-colors"
            >
              Quero ser Sócio <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/transparencia"
              className="inline-flex items-center gap-2 h-12 px-8 rounded-lg bg-white/10 text-white font-medium hover:bg-white/20 transition-colors border border-white/20"
            >
              Portal da Transparência
            </Link>
          </div>
        </div>
      </section>

      <Dialog
        open={!!selectedNews}
        onOpenChange={(open) => {
          if (!open) setSelectedNews(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedNews && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl leading-snug">{selectedNews.title}</DialogTitle>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[#D62828] bg-[#D62828]/5 px-2 py-0.5 rounded">
                    {selectedNews.category}
                  </span>
                  <span className="text-sm text-gray-400">{selectedNews.published_at}</span>
                </div>
              </DialogHeader>

              {selectedNews.image && (
                <img
                  src={imageUrl(selectedNews.image)}
                  alt={selectedNews.title}
                  className="w-full h-64 object-contain rounded-lg mt-4 bg-gray-50"
                />
              )}

              {"content" in selectedNews && selectedNews.content ? (
                <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {selectedNews.content}
                </div>
              ) : selectedNews.summary ? (
                <div className="text-sm text-gray-700 leading-relaxed">{selectedNews.summary}</div>
              ) : null}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
