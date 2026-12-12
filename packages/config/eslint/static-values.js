/**
 * What a name or a member can be, as far as one file says. It lets a lint rule
 * see a value that was given a name or put in an object first.
 */

/**
 * Stands for a member of something this file doesn't spell out, such as a
 * token taken from an import.
 */
const ELSEWHERE = { type: "MemberExpression" };

/** TypeScript and `?.` around an expression, which change nothing about it. */
const WRAPPERS = [
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
  "ChainExpression",
];

/** How many names to follow, so names that go in a circle end. */
export const MAX_DEPTH = 10;

/** @param {any} node A property's key or a member's property. */
export const keyName = (node) =>
  node.type === "Identifier" ? node.name : String(node.value);

/**
 * @param {import("eslint").SourceCode} sourceCode
 */
export const createStaticValues = (sourceCode) => {
  /** @param {any} node An identifier. */
  const findVariable = (node) => {
    /** @type {import("eslint").Scope.Scope | null} */
    let scope = sourceCode.getScope(node);
    while (scope && !scope.set.has(node.name)) scope = scope.upper;

    return scope?.set.get(node.name);
  };

  /**
   * The expressions `node` can be: more than one for a member picked at run
   * time, none for a member that isn't there, and `node` itself when the file
   * doesn't tell.
   * @param {any} node
   * @param {number} [depth]
   * @returns {any[]}
   */
  const valuesOf = (node, depth = 0) => {
    if (depth > MAX_DEPTH) return [];
    if (WRAPPERS.includes(node.type)) return valuesOf(node.expression, depth);
    if (node.type === "Identifier") return valuesOfName(node, depth);
    if (node.type !== "MemberExpression") return [node];

    const { object, property, computed } = node;
    // `a.b` and `a["b"]` name their member; `a[b]` picks one at run time.
    const name =
      !computed || property.type === "Literal" ? keyName(property) : undefined;

    return membersOf(object, name, depth + 1);
  };

  /**
   * @param {any} node An identifier.
   * @param {number} depth
   * @returns {any[]}
   */
  const valuesOfName = (node, depth) => {
    const variable = findVariable(node);
    /** @type {any} */
    const definition = variable?.defs[0];
    if (!definition) return [node];

    // `(duration = 0.3) =>` and `({ duration = 0.3 }) =>`.
    if (definition.type === "Parameter") {
      const { parent } = definition.name;
      return parent.type === "AssignmentPattern"
        ? valuesOf(parent.right, depth + 1)
        : [node];
    }

    const isSetOnce = variable?.references.every(
      (reference) =>
        !reference.isWrite() || /** @type {any} */ (reference).init,
    );
    const { id, init } = definition.node;
    if (definition.type !== "Variable" || !isSetOnce || !init) return [node];

    if (id.type === "Identifier") return valuesOf(init, depth + 1);
    if (id.type !== "ObjectPattern") return [node];

    // `const { fast } = timings;`
    const taken = id.properties.find(
      (/** @type {any} */ property) =>
        property.value === definition.name ||
        property.value?.left === definition.name,
    );
    return taken ? membersOf(init, keyName(taken.key), depth + 1) : [node];
  };

  /**
   * The values of the member `name` of `object`, or of any member when `name`
   * is not known.
   * @param {any} object
   * @param {string | undefined} name
   * @param {number} depth
   * @returns {any[]}
   */
  const membersOf = (object, name, depth) =>
    valuesOf(object, depth).flatMap((value) => {
      if (value.type === "ArrayExpression") {
        const items =
          name === undefined ? value.elements : [value.elements[Number(name)]];
        return items
          .filter(Boolean)
          .flatMap((/** @type {any} */ item) => valuesOf(item, depth + 1));
      }
      if (value.type !== "ObjectExpression") return [ELSEWHERE];

      const found = [];
      // The last property of a name wins.
      for (const property of [...value.properties].reverse()) {
        if (property.type === "SpreadElement") {
          const spread = membersOf(property.argument, name, depth + 1);
          found.push(...spread);
          if (name !== undefined && spread.length > 0) break;
        } else if (name === undefined || keyName(property.key) === name) {
          found.push(...valuesOf(property.value, depth + 1));
          if (name !== undefined) break;
        }
      }
      return found;
    });

  return valuesOf;
};
