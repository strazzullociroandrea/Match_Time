"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import type {MatchSchema} from "@/types/match-schema";
import {Navbar} from "@/components/navbar";
import {Hero} from "@/components/hero";
import {Card} from "@/components/ui/card.tsx";
import {Badge} from "@/components/ui/badge";
import {
    AlertCircle,
    CalendarCheck,
    CalendarDays,
    CalendarX2,
    Clock,
    Code2,
    Info,
    RefreshCw,
    Sparkles,
} from "lucide-react";
import {Match} from "@/components/match.tsx";
import {Spinner} from "@/components/ui/spinner";

const toMonthSlug = (value: string) =>
    value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

const isMissingValue = (val?: string | null) =>
    !val || val.trim() === "" || val.trim().toLowerCase() === "da definire";

interface StatusBannerProps {
    tone: "error" | "primary";
    badge: string;
    title: string;
    description: string;
    code?: string;
    icon: React.ReactNode;
    action?: React.ReactNode;
}

const StatusBanner = ({
                          tone,
                          badge,
                          title,
                          description,
                          code,
                          icon,
                          action,
                      }: StatusBannerProps) => {
    const isError = tone === "error";
    return (
        <Card
            className={`relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 rounded-2xl bg-card/95 backdrop-blur-sm p-5 sm:p-6 border shadow-lg shadow-black/5 transition-all duration-300 w-full overflow-hidden ${
                isError
                    ? "border-red-500/20 hover:border-red-500/40"
                    : "border-primary/20 hover:border-primary/40"
            }`}
        >
            <div className="flex items-start gap-4 w-full min-w-0">
                <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                        isError
                            ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                            : "bg-primary/10 text-primary border-primary/20"
                    }`}
                >
                    {icon}
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <Badge
                        variant="outline"
                        className={`text-[10px] sm:text-xs py-0.5 px-2.5 font-semibold rounded-full border w-fit ${
                            isError
                                ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                                : "bg-primary/10 text-primary border-primary/20"
                        }`}
                    >
                        {badge}
                    </Badge>
                    <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                        {title}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {description}
                    </p>
                    {code && (
                        <p className="text-[11px] sm:text-xs text-muted-foreground/80 leading-relaxed pt-0.5">
                            Se ritieni si tratti di un errore contattaci comunicando il
                            codice{" "}
                            <span className="font-bold text-foreground font-mono px-1.5 py-0.5 rounded bg-muted">
                                {code}
                            </span>
                            .
                        </p>
                    )}
                </div>
            </div>
            {action && <div className="shrink-0 w-full sm:w-auto">{action}</div>}
        </Card>
    );
};

export const PageManager = () => {
    const [matches, setMatches] = useState<MatchSchema[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdate, setLastUpdate] = useState<string | null>(null);

    const fetchMatches = useCallback(async (signal?: AbortSignal) => {
        try {
            const url = import.meta.env.PUBLIC_URL_API;
            const category = import.meta.env.PUBLIC_CATEGORY;
            const team = import.meta.env.PUBLIC_TEAM;

            if (!url) {
                throw new Error("Configurazione API mancante (PUBLIC_URL_API).");
            }

            const response = await fetch(url, {
                method: "POST",
                cache: "no-store",
                signal,
                headers: {
                    "content-type": "application/json",
                },
                body: JSON.stringify({category, team}),
            });

            if (!response.ok) {
                throw new Error(`Matches API returned HTTP ${response.status}`);
            }

            const data = await response.json();
            if (signal?.aborted) return;
            setMatches(Array.isArray(data.matches) ? data.matches : []);
            setLastUpdate(data.lastUpdate ?? null);
            setError(null);
        } catch (err: unknown) {
            if (err instanceof DOMException && err.name === "AbortError") {
                return;
            }
            console.error("[ERROR-REFRESH] Unable to fetch matches:", err);
            const message = err instanceof Error ? err.message : "Errore di caricamento";
            setError(message);
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        fetchMatches(controller.signal).then(() => {
            if (!controller.signal.aborted) {
                console.log("[INFO-REFRESH] Matches fetched successfully.");
            }
        });

        const interval = setInterval(() => {
            void fetchMatches(controller.signal);
        }, 600_000);

        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, [fetchMatches]);

    const firstMatchNear = useMemo(
        () =>
            matches.find((match) => match.status === "Prossima") ??
            matches.find((match) => match.status === "In programma") ??
            null,
        [matches]
    );

    const undefinedMatches = useMemo(
        () =>
            matches.filter(
                (m) => isMissingValue(m.date) || isMissingValue(m.hour) || m.status === "Rinviata"
            ),
        [matches]
    );

    const isFinished = useMemo(
        () =>
            matches.length > 0 &&
            matches.every(
                (match) =>
                    match.status === "Conclusa" ||
                    match.status === "Rinviata" ||
                    match.status === "Non definita"
            ),
        [matches]
    );

    const dividedPerMonth = useMemo(() => {
        const grouped: Record<string, MatchSchema[]> = {};
        const tbd: MatchSchema[] = [];

        for (const match of matches) {
            if (isMissingValue(match.date)) {
                tbd.push(match);
                continue;
            }
            const parts = match.date.split("/");
            if (parts.length !== 3) {
                tbd.push(match);
                continue;
            }

            const [, mm, yyyy] = parts;
            const date = new Date(Number(yyyy), Number(mm) - 1, 1);
            if (Number.isNaN(date.getTime())) {
                tbd.push(match);
                continue;
            }

            const month = date.toLocaleString("it-IT", {
                month: "long",
                year: "numeric",
            });

            (grouped[month] ??= []).push(match);
        }

        if (tbd.length > 0) {
            grouped["Da definire"] = tbd;
        }

        return grouped;
    }, [matches]);

    const monthEntries = Object.entries(dividedPerMonth);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <Navbar/>
                <Hero/>
                <main className="container mx-auto -mt-24 px-5 pb-12 relative z-10 space-y-8">
                    <Card className="rounded-2xl bg-card/95 backdrop-blur-sm p-6 border border-border/80 shadow-lg shadow-black/5">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                                <Spinner className="w-6 h-6 animate-spin"/>
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                                <h3 className="text-sm font-bold text-foreground tracking-tight">
                                    Caricamento calendario in corso
                                </h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Stiamo recuperando le ultime informazioni sulle partite...
                                </p>
                            </div>
                        </div>
                    </Card>

                    <div className="space-y-4">
                        <div className="h-7 w-40 rounded-lg bg-muted animate-pulse"/>
                        <div className="space-y-3">
                            {[0, 1, 2].map((i) => (
                                <div
                                    key={i}
                                    className="h-24 w-full rounded-2xl bg-muted/60 border border-border/50 animate-pulse"
                                />
                            ))}
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Navbar/>
            <Hero/>

            <main className="flex-1">
                {error ? (
                    <div className="container mx-auto -mt-24 px-5 pb-12 relative z-10">
                        <StatusBanner
                            tone="error"
                            badge="Errore di connessione"
                            title="Impossibile caricare il calendario"
                            description={error}
                            icon={<AlertCircle className="w-6 h-6"/>}
                            action={
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        void fetchMatches();
                                    }}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm cursor-pointer"
                                >
                                    <RefreshCw className="w-3.5 h-3.5"/>
                                    Riprova
                                </button>
                            }
                        />
                    </div>
                ) : matches.length === 0 ? (
                    <div className="container mx-auto -mt-24 px-5 pb-12 relative z-10">
                        <StatusBanner
                            tone="error"
                            badge="Nessuna partita"
                            title="Nessuna gara programmata"
                            description="Al momento non risultano partite programmate per questa stagione sportiva."
                            code="00D1"
                            icon={<CalendarX2 className="w-6 h-6"/>}
                        />
                    </div>
                ) : (
                    <>
                         <div className="container mx-auto -mt-24 px-5 relative z-10">
                            {!isFinished && firstMatchNear ? (
                                <div className="space-y-2.5">
                                    <div className="flex items-center gap-2 px-1">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-primary text-primary-foreground shadow-sm">
                                            <Sparkles className="w-3 h-3"/>
                                            {firstMatchNear.status === "Prossima"
                                                ? "Prossima partita"
                                                : "Prossima in programma"}
                                        </span>
                                    </div>
                                    <div className="rounded-2xl shadow-xl shadow-black/5">
                                        <Match match={firstMatchNear} key={firstMatchNear.id}/>
                                    </div>
                                </div>
                            ) : (
                                <StatusBanner
                                    tone="primary"
                                    badge="Stagione conclusa"
                                    title="Non ci sono prossime partite in programma"
                                    description="Tutte le gare della stagione corrente risultano terminate o ancora da definire. Puoi consultare lo storico completo qui sotto."
                                    code="00D2"
                                    icon={<CalendarCheck className="w-6 h-6"/>}
                                />
                            )}
                        </div>

                         <section className="container mx-auto px-5 mt-12 mb-16">
                            <div className="flex flex-col gap-5 mb-8 border-b border-border/60 pb-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                                            Calendario Partite
                                        </h1>
                                        <p className="text-xs sm:text-sm text-muted-foreground">
                                            Tutte le gare della stagione ordinate cronologicamente
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {undefinedMatches.length > 0 && (
                                            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                                                <AlertCircle className="w-3.5 h-3.5"/>
                                                {undefinedMatches.length}{" "}
                                                {undefinedMatches.length === 1
                                                    ? "da definire"
                                                    : "da definire"}
                                            </span>
                                        )}
                                        <span className="text-xs font-bold text-muted-foreground bg-muted border border-border/60 px-3 py-1.5 rounded-full">
                                            {matches.length}{" "}
                                            {matches.length === 1 ? "partita" : "partite"} totali
                                        </span>
                                    </div>
                                </div>

                                {monthEntries.length > 1 && (
                                    <nav
                                        aria-label="Navigazione mesi"
                                        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
                                    >
                                        <span className="text-xs font-semibold text-muted-foreground shrink-0 mr-1">
                                            Mesi:
                                        </span>
                                        {monthEntries.map(([month]) => {
                                            const slug = toMonthSlug(month);
                                            const isTbd = month === "Da definire";
                                            return (
                                                <a
                                                    key={`nav-${slug}`}
                                                    href={`#${slug}`}
                                                    className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all shrink-0 ${
                                                        isTbd
                                                            ? "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400 hover:bg-amber-500 hover:text-white"
                                                            : "bg-primary/5 border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground"
                                                    }`}
                                                >
                                                    {month.charAt(0).toUpperCase() + month.slice(1)}
                                                </a>
                                            );
                                        })}
                                    </nav>
                                )}
                            </div>

                            <div className="space-y-10">
                                {monthEntries.map(([month, monthMatches]) => {
                                    const slug = toMonthSlug(month);
                                    const isTbd = month === "Da definire";
                                    return (
                                        <div key={slug} id={slug} className="space-y-4 scroll-mt-24">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-black text-xs uppercase tracking-widest shrink-0 ${
                                                        isTbd
                                                            ? "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400"
                                                            : "bg-primary/10 border-primary/20 text-primary"
                                                    }`}
                                                >
                                                    <CalendarDays className="w-4 h-4"/>
                                                    {month}
                                                </div>
                                                <div className="h-px flex-1 bg-border/60"/>
                                                <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                                                    {monthMatches.length}{" "}
                                                    {monthMatches.length === 1 ? "gara" : "gare"}
                                                </span>
                                            </div>

                                            <div className="space-y-3.5">
                                                {monthMatches.map((match, index) => (
                                                    <Match match={match} key={match.id || index}/>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </>
                )}
            </main>

            <footer className="border-t border-border/60 bg-card/30 mt-auto pt-10 pb-8">
                <div className="container mx-auto px-5 flex flex-col gap-6 text-xs text-muted-foreground">
                    <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/40 border border-border/60 max-w-5xl mx-auto">
                        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5"/>
                        <p className="leading-relaxed text-left">
                            Progetto indipendente. Tutti i dati visualizzati sono di proprietà del
                            comitato <span className="font-semibold text-foreground">PGS Milano</span>{" "}
                            e sono resi disponibili al pubblico dagli stessi tramite il loro sito web.
                            L&apos;applicazione si limita a facilitarne la consultazione. L&apos;autore
                            non è responsabile di eventuali inesattezze o discrepanze nei dati mostrati.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 text-center sm:text-left">
                        <div className="flex items-center gap-1.5 font-medium">
                            <Clock className="w-3.5 h-3.5 text-primary"/>
                            <span>
                                Ultimo aggiornamento partite:{" "}
                                <span className="font-semibold text-foreground">
                                    {lastUpdate ?? "N/D"}
                                </span>
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5 font-medium">
                            <Code2 className="w-3.5 h-3.5 text-primary"/>
                            <span>
                                Developed by{" "}
                                <a
                                    href="https://cirostrazzullo.it"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-foreground hover:text-primary transition-colors underline underline-offset-4 decoration-primary/30 hover:decoration-primary"
                                >
                                    Ciro A. Strazzullo
                                </a>
                            </span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
};
