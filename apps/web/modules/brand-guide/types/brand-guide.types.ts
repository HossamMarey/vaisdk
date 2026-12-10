export type ColorGroupId =
  | "actions"
  | "surfaces"
  | "ink"
  | "accents"
  | "semantic"
  | "codeAndDisabled"
  | "other";

export interface ColorSwatchEntry {
  readonly name: string;
  readonly group: ColorGroupId;
  readonly lightHex: string;
  readonly darkHex: string | null;
  readonly pairedTokenName: string | null;
  readonly lightPairHex: string | null;
  readonly darkPairHex: string | null;
  readonly lightLabelHex: string | null;
  readonly darkLabelHex: string | null;
  readonly lightContrast: number | null;
  readonly darkContrast: number | null;
  readonly isTextToken: boolean;
  readonly isBorderToken: boolean;
}

export interface ColorGroupSection {
  readonly id: ColorGroupId;
  readonly items: readonly ColorSwatchEntry[];
}

export interface TypographyTokenSpec {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontWeight: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
}

export interface TypographyPairEntry {
  readonly baseName: string;
  readonly latinSpec: TypographyTokenSpec | null;
  readonly arabicName: string | null;
  readonly arabicSpec: TypographyTokenSpec | null;
  readonly isMonospace: boolean;
}

export interface SpacingEntry {
  readonly name: string;
  readonly value: number;
  readonly isLayoutDimension: boolean;
}

export interface RadiusEntry {
  readonly name: string;
  readonly value: number;
  readonly isPill: boolean;
}

export interface ComponentTokenSpec {
  readonly backgroundColor?: string;
  readonly textColor?: string;
  readonly typography?: TypographyTokenSpec;
  readonly rounded?: number | string;
  readonly padding?: number | string;
  readonly height?: number | string;
  readonly width?: number | string;
}

export interface ComponentStateVariant {
  readonly name: string;
  readonly stateKey: "hover" | "pressed" | "disabled" | "active";
  readonly token: ComponentTokenSpec;
}

export interface ComponentGroupEntry {
  readonly baseName: string;
  readonly baseToken: ComponentTokenSpec;
  readonly states: readonly ComponentStateVariant[];
}
