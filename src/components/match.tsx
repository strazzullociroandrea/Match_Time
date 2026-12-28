import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {MapPin, ChevronRight, Calendar, Clock, Check, Copy, Trophy, Home, Plane} from "lucide-react";
import {getNavigationLink} from "@/lib/get-navigation-link.ts";
import type {MatchSchema} from "@/types/match-schema.ts";
import {useState} from "react";
import {Button} from "@/components/ui/button";

const STATUS_STYLES: Record<string, string> = {
    "In programma": "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400",
    "Prossima": "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
    "Disputata": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
    "Conclusa": "bg-muted text-muted-foreground border-border/80",
    "Rinviata": "bg-orange-500/10 text-orange-700 border-orange-500/25 dark:text-orange-300",
    "Non definita": "bg-muted text-muted-foreground border-border",
};

export const Match = ({match}: { match: MatchSchema }) => {
    const [copied, setCopied] = useState(false);

    const isConclusa = match.status === "Conclusa";
    const isProssima = match.status === "Prossima";

    const normalizedPlace = match.place?.trim() ?? "";
    const hasValidPlace =
        normalizedPlace.length > 0 &&
        !["luogo da definire", "indirizzo non disponibile", "da definire"].includes(
            normalizedPlace.toLowerCase()
        );

    const canNavigate = hasValidPlace && !isConclusa;

    const hasScore =
        isConclusa &&
        typeof match.puntiHome === "number" &&
        typeof match.puntiGuest === "number" &&
        (match.puntiHome > 0 || match.puntiGuest > 0);

    const homeWon = isConclusa && (match.puntiHome ?? 0) > (match.puntiGuest ?? 0);
    const guestWon = isConclusa && (match.puntiGuest ?? 0) > (match.puntiHome ?? 0);

    const handleCopyAddress = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (!hasValidPlace) return;

        try {
            await navigator.clipboard.writeText(normalizedPlace);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Impossibile copiare l'indirizzo:", err);
        }
    };

    return (
        <Card
            className={`group relative flex flex-col md:flex-row items-stretch justify-between gap-4 md:gap-6 rounded-2xl bg-card p-4 sm:p-5 transition-all duration-300 w-full overflow-hidden ${
                isProssima
                    ? "border-amber-500/40 ring-1 ring-amber-500/20 shadow-md hover:shadow-xl hover:border-amber-500/60"
                    : isConclusa
                        ? "border-border/60 opacity-80 bg-muted/20 hover:opacity-95"
                        : "border-border/80 hover:shadow-lg hover:border-primary/40"
            }`}
        >
            <div
                aria-hidden="true"
                className={`hidden md:block absolute left-0 top-3 bottom-3 w-1 rounded-r-full ${
                    isProssima
                        ? "bg-amber-500"
                        : isConclusa
                            ? "bg-border"
                            : "bg-primary/50"
                }`}
            />

            <div
                className={`flex md:flex-col items-center justify-between md:justify-center border rounded-xl p-3 md:py-3 md:px-4 shrink-0 md:w-36 gap-2 ${
                    isProssima
                        ? "bg-amber-500/8 border-amber-500/20"
                        : isConclusa
                            ? "bg-muted/30 border-border/50 text-muted-foreground"
                            : "bg-muted/40 md:bg-primary/5 border-border/60 md:border-primary/15"
                }`}
            >
                <div className="flex items-center gap-1.5 md:flex-col md:gap-0.5 text-center">
                    <Clock
                        className={`w-3.5 h-3.5 md:hidden ${
                            isProssima
                                ? "text-amber-600 dark:text-amber-400"
                                : isConclusa
                                    ? "text-muted-foreground"
                                    : "text-primary"
                        }`}
                    />
                    <span
                        className={`text-xl md:text-2xl font-black tracking-tight leading-none tabular-nums ${
                            isProssima
                                ? "text-amber-700 dark:text-amber-300"
                                : isConclusa
                                    ? "text-muted-foreground"
                                    : "text-foreground md:text-primary"
                        }`}
                    >
						{match.hour || "--:--"}
					</span>
                </div>

                <div className="h-3 w-px bg-border md:hidden"/>

                <div className="flex items-center gap-1.5 md:flex-col text-center">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground md:hidden"/>
                    <span
                        className="text-xs md:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider tabular-nums">
						{match.date || "Da definire"}
					</span>
                </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant="outline"
                            className={`text-[10px] sm:text-xs py-0.5 px-2.5 font-semibold rounded-full border ${
                                STATUS_STYLES[match.status] ?? STATUS_STYLES["Non definita"]
                            }`}
                        >
                            {match.status}
                        </Badge>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:gap-4 w-full pt-0.5">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {homeWon && <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0"/>}
                            <span
                                className={`text-sm sm:text-base truncate text-left ${
                                    homeWon
                                        ? "font-black text-foreground"
                                        : isConclusa
                                            ? "font-semibold text-muted-foreground"
                                            : "font-extrabold text-foreground"
                                }`}
                            >
								{match.home}
							</span>
                        </div>

                        {hasScore ? (
                            <div
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted border border-border/80 shrink-0 tabular-nums">
								<span
                                    className={`text-xs sm:text-sm font-black ${
                                        homeWon ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                                    }`}
                                >
									{match.puntiHome}
								</span>
                                <span className="text-[10px] text-muted-foreground font-bold">-</span>
                                <span
                                    className={`text-xs sm:text-sm font-black ${
                                        guestWon ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                                    }`}
                                >
									{match.puntiGuest}
								</span>
                            </div>
                        ) : (
                            <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest shrink-0 border ${
                                    isProssima
                                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                        : isConclusa
                                            ? "bg-muted text-muted-foreground border-border"
                                            : "bg-primary/10 text-primary border-primary/20"
                                }`}
                            >
								VS
							</span>
                        )}

                        <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
							<span
                                className={`text-sm sm:text-base truncate text-right ${
                                    guestWon
                                        ? "font-black text-foreground"
                                        : isConclusa
                                            ? "font-semibold text-muted-foreground"
                                            : "font-extrabold text-foreground"
                                }`}
                            >
								{match.guest}
							</span>
                            {guestWon && <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0"/>}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 text-muted-foreground/90 pt-2 border-t border-border/40">
                    <MapPin
                        className={`w-4 h-4 shrink-0 ${
                            isProssima
                                ? "text-amber-600 dark:text-amber-400"
                                : isConclusa
                                    ? "text-muted-foreground"
                                    : "text-primary"
                        }`}
                    />
                    <span className="text-xs font-medium truncate leading-relaxed">
						{hasValidPlace ? normalizedPlace : "Luogo da definire"}
					</span>
                </div>
            </div>

            <div
                className="flex items-center justify-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 md:pl-2 shrink-0">
                <Button
                    type="button"
                    onClick={handleCopyAddress}
                    disabled={!hasValidPlace || isConclusa}
                    title={copied ? "Indirizzo copiato" : "Copia indirizzo"}
                    aria-label={copied ? "Indirizzo copiato" : "Copia indirizzo"}
                    className={`flex items-center justify-center p-4 rounded-xl transition-all duration-200 ${
                        hasValidPlace
                            ? "cursor-pointer bg-secondary/70 text-secondary-foreground hover:bg-secondary shadow-xs"
                            : "bg-secondary/30 text-muted-foreground/40 cursor-not-allowed opacity-50"
                    }`}
                >
                    {copied ? <Check className="w-4 h-4 text-emerald-600 p-2"/> : <Copy className="w-4 h-4"/>}
                </Button>

                {canNavigate ? (
                    <a
                        href={getNavigationLink(normalizedPlace)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-200 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-semibold shadow-sm hover:shadow"
                    >
                        <span className="text-xs">Apri Navigatore</span>
                        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5"/>
                    </a>
                ) : (
                    <span
                        aria-disabled="true"
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-secondary/40 text-muted-foreground/60 cursor-not-allowed opacity-60 font-medium select-none"
                    >
						<span className="text-xs">Apri Navigatore</span>
						<ChevronRight className="w-4 h-4"/>
					</span>
                )}
            </div>
        </Card>
    );
};
