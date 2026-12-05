// Public surface of the catalog feature: server components and pure builders only.
export { ProductPage, type ProductPageProps } from "./product-page";
export { buildReadyMessage, type ReadyMessageInput } from "./ready-message";
export { ProductCard, type CardLabels, type LinkComponent, type ProductCardProps } from "./components/product-card";
export { EAGER_CARDS, ProductGrid, type ProductGridProps } from "./components/product-grid";
export { CatalogView, type CatalogViewProps } from "./components/catalog-view";
export { CategoryRow, type CategoryRowProps } from "./components/category-row";
export { EmptyCatalogNote, type EmptyCatalogNoteProps } from "./components/empty-catalog-note";
export { getCardLabels } from "./card-labels";
export { CategoryTiles, EAGER_TILES, type CategoryTilesProps } from "./components/category-tiles";
export { HomeView, type HomeViewProps } from "./components/home-view";
