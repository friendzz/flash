import {
  Apple, Baby, Banana, Bean, Beef, Beer, Bike, Cake, Candy, Car, Carrot, Cat, ChefHat, Cherry, Citrus,
  Coffee, Cookie, CreditCard, Croissant, CupSoda, Dog, Donut, Drumstick, Dumbbell, Egg, Fish, Flame, Fuel,
  Gift, Grape, Hamburger, Heart, House, IceCreamCone, Leaf, Martini, Milk, Pill, Pizza, Popcorn, Salad,
  Sandwich, ShoppingBasket, ShoppingCart, Soup, Sparkles, Sprout, Star, Store, Utensils, UtensilsCrossed,
  Wallet, Wheat, Wine, Zap, type LucideIcon, type LucideProps,
} from 'lucide-react'

/** Biblioteca curada (lucide) + rótulos pt-BR p/ busca */
export const ICONS: Record<string, { C: LucideIcon; label: string }> = {
  ShoppingCart: { C: ShoppingCart, label: 'carrinho mercado compras' },
  ShoppingBasket: { C: ShoppingBasket, label: 'cesta mercado feira' },
  Store: { C: Store, label: 'loja mercado' },
  Utensils: { C: Utensils, label: 'talheres refeição almoço' },
  UtensilsCrossed: { C: UtensilsCrossed, label: 'restaurante refeição' },
  ChefHat: { C: ChefHat, label: 'chef cozinha' },
  Soup: { C: Soup, label: 'sopa prato' },
  Salad: { C: Salad, label: 'salada saudável' },
  Sandwich: { C: Sandwich, label: 'sanduíche lanche' },
  Hamburger: { C: Hamburger, label: 'hambúrguer lanche' },
  Pizza: { C: Pizza, label: 'pizza' },
  Drumstick: { C: Drumstick, label: 'frango coxinha' },
  Beef: { C: Beef, label: 'carne açougue churrasco' },
  Fish: { C: Fish, label: 'peixe sushi' },
  Egg: { C: Egg, label: 'ovo café da manhã' },
  Croissant: { C: Croissant, label: 'padaria pão croissant' },
  Wheat: { C: Wheat, label: 'trigo pão padaria' },
  Coffee: { C: Coffee, label: 'café cafeteria' },
  Milk: { C: Milk, label: 'leite laticínio' },
  CupSoda: { C: CupSoda, label: 'refrigerante bebida' },
  Beer: { C: Beer, label: 'cerveja bar' },
  Wine: { C: Wine, label: 'vinho' },
  Martini: { C: Martini, label: 'drink bar' },
  Apple: { C: Apple, label: 'maçã fruta hortifruti' },
  Banana: { C: Banana, label: 'banana fruta' },
  Cherry: { C: Cherry, label: 'cereja fruta' },
  Grape: { C: Grape, label: 'uva fruta' },
  Citrus: { C: Citrus, label: 'limão laranja fruta' },
  Carrot: { C: Carrot, label: 'cenoura legume hortifruti' },
  Bean: { C: Bean, label: 'feijão grão' },
  Sprout: { C: Sprout, label: 'broto orgânico' },
  Leaf: { C: Leaf, label: 'folha natural vegano' },
  Cake: { C: Cake, label: 'bolo doce' },
  Cookie: { C: Cookie, label: 'biscoito cookie' },
  Donut: { C: Donut, label: 'donut doce' },
  Candy: { C: Candy, label: 'bala doce' },
  IceCreamCone: { C: IceCreamCone, label: 'sorvete' },
  Popcorn: { C: Popcorn, label: 'pipoca cinema' },
  CreditCard: { C: CreditCard, label: 'cartão' },
  Wallet: { C: Wallet, label: 'carteira' },
  Zap: { C: Zap, label: 'raio flash' },
  Flame: { C: Flame, label: 'fogo' },
  Sparkles: { C: Sparkles, label: 'brilho' },
  Star: { C: Star, label: 'estrela favorito' },
  Heart: { C: Heart, label: 'coração' },
  Gift: { C: Gift, label: 'presente' },
  House: { C: House, label: 'casa' },
  Baby: { C: Baby, label: 'bebê' },
  Dog: { C: Dog, label: 'cachorro pet' },
  Cat: { C: Cat, label: 'gato pet' },
  Pill: { C: Pill, label: 'farmácia remédio' },
  Dumbbell: { C: Dumbbell, label: 'academia' },
  Bike: { C: Bike, label: 'bike' },
  Car: { C: Car, label: 'carro' },
  Fuel: { C: Fuel, label: 'combustível' },
}

export const ICON_NAMES = Object.keys(ICONS)

export function CardIcon({ name, ...props }: { name: string } & LucideProps) {
  const C = (ICONS[name] ?? ICONS.CreditCard).C
  return <C {...props} />
}

export const SWATCHES = [
  '#6D3BFF', '#2E90FA', '#06AED4', '#12B76A', '#66C61C', '#FDB022',
  '#F79009', '#F04438', '#EE46BC', '#9E77ED', '#475467', '#0F766E',
]
