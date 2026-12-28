// esbuild loads stylesheets as text in the preview bundles.
declare module "*.css" {
  const content: string;
  export default content;
}
