import { Category } from "./category.models";
import { Level } from "./level.models";

export interface PageCategory {
    content:          Category[];
    totalPages:       number;
    totalElements:    number;
    size:             number;
    number:           number;
    numberOfElements: number;
    
}
export interface PageLevel {
    content:          Level[];
    totalPages:       number;
    totalElements:    number;
    size:             number;
    number:           number;
    numberOfElements: number;
    
}
