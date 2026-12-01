declare module "svg-maps__common" {
  export type Map = {
    label: string;
    viewBox: string;
    locations: Array<{ name: string; id: string; path: string }>;
  };
}
