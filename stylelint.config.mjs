export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Menubar v11 and Footer class names are part of the approved markup
    // contract and include camelCase names such as barInner and avatarBtn.
    'selector-class-pattern': null,
    // The approved static-page footer uses a multi-stop neutral gradient.
    'color-function-notation': 'legacy',
    'alpha-value-notation': 'number',
    // Custom properties are the shared design-system public API.
    'custom-property-pattern': null,
    // Existing Menubar v11 rules intentionally combine related declarations
    // for the fixed 52px bar; readability is enforced by Prettier.
    'declaration-block-no-redundant-longhand-properties': null,
    // Preserve the verified static-page breakpoints in familiar max-width /
    // min-width form and the Safari backdrop-filter prefix.
    'media-feature-range-notation': null,
    'property-no-vendor-prefix': null,
    // Menubar v11 keeps its approved selector order; specificity is scoped
    // under .site-header and covered by behaviour/CSS contract tests.
    'no-descending-specificity': null,
  },
}
