// 最小微信小程序全局声明,仅供 tsc 类型检查;真机由微信开发者工具提供真实 API。
declare function App(options: Record<string, unknown>): void;
declare function Page(options: Record<string, unknown>): void;

interface WxGlobal {
  [key: string]: any;
}

declare const wx: WxGlobal;

interface CanvasRenderingContext2D {
  fillStyle: string;
  fillRect(x: number, y: number, w: number, h: number): void;
  scale(x: number, y: number): void;
}
