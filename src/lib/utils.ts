import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const typeTranslations: Record<string, string> = {
  clothing_store: 'Tienda de Ropa',
  wholesaler: 'Mayorista',
  manufacturer: 'Fabricante',
  shoe_store: 'Zapatería',
  home_goods_store: 'Tienda de Hogar',
  furniture_store: 'Mueblería',
  electronics_store: 'Tienda de Electrónica',
  hardware_store: 'Ferretería',
  grocery_store: 'Supermercado',
  department_store: 'Gran Almacén',
  shopping_mall: 'Centro Comercial',
  jewelry_store: 'Joyería',
  book_store: 'Librería',
  car_dealer: 'Concesionario',
  car_repair: 'Taller',
  pharmacy: 'Farmacia',
  supermarket: 'Supermercado',
  store: 'Tienda',
  health: 'Salud',
  food: 'Alimentación',
  finance: 'Finanzas',
  beauty_salon: 'Salón de Belleza',
  hair_care: 'Peluquería',
  // Ignore generic, unhelpful types
  point_of_interest: '',
  establishment: '',
};

export function translateGoogleApiTypes(types: string | undefined | null): string {
  if (!types) return 'Sector Desconocido';

  const typeList = types.split(', ');
  
  const translatedTypes = typeList
    .map(type => typeTranslations[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
    .filter(Boolean); // Filter out empty strings from ignored types

  if (translatedTypes.length === 0) return 'Sector Desconocido';
  
  // Return the first 2 most relevant types
  return translatedTypes.slice(0, 2).join(', ');
}
