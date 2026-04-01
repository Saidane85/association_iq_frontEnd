import { Category } from "./category.models";

export interface Level {
    id:        number;
    libelle:   string;
    ordre?:    number;
    isTerminal?: boolean;
    category: Category;
}
