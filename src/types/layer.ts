export type LayerType = "image" | "text" | "shape";

export interface Transform {
  position: { x: number; y: number };
  rotation: number;
  scale: { x: number; y: number };
  dimensions: { width: number; height: number };
  flipx: boolean;
  flipy: boolean;
}

export interface BaseLayer {
  id: string;
  type: LayerType;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  transform: Transform;
}

export interface ImageLayer extends BaseLayer {
  type: "image";
  assetId: string;
  crop?: Crop;
  adjustments: ImageAdjustments;
  preset?: ImagePreset;
}

export interface TextLayer extends BaseLayer {
  type: "text";
  fontFamily: string;
  fontSize: number;
  content: string;
  fontWeight: number;
  alignment: "left" | "center" | "right";
  fillColor: string;
}

export interface ShapeLayer extends BaseLayer {
  type: "shape";
  shapeType: "rectangle" | "circle" | "polygon";
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
}

export type Layer = ImageLayer | TextLayer | ShapeLayer;

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
}

export interface ImagePreset {
  id: string;
  name: string;
  adjustments: ImageAdjustments;
}


export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}


export type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten";

