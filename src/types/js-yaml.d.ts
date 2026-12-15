declare module "js-yaml" {
  export function load(input: string): unknown;

  const jsYaml: {
    load: typeof load;
  };

  export default jsYaml;
}
