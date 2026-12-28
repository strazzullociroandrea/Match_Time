export interface MatchSchema {
    puntiGuest: number;
    puntiHome: number;
    day: string,
    number: string,
    category: string,
    id: string,
    date: string,
    hour: string,
    home: string,
    guest: string,
    place: string,
    isHome: boolean,
    status: "In programma" | "Prossima" | "Conclusa" | "Rinviata" | "Non definita"
}