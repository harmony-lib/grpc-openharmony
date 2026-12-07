/**
 * DemoTheme — 演示工程的 iOS 风格设计令牌（浅色）。
 *
 * 颜色取自 iOS 系统色板：分组列表背景、系统蓝/绿/红/橙/紫、分隔线与次要文字色。
 */

export class Theme {
  /** 页面背景（iOS systemGroupedBackground）。 */
  static readonly bg: string = '#F2F2F7';
  /** 卡片 / 分组单元格背景。 */
  static readonly card: string = '#FFFFFF';
  /** 单元格按下态。 */
  static readonly pressed: string = '#E5E5EA';

  /** 主文字色。 */
  static readonly label: string = '#1C1C1E';
  /** 次要文字色。 */
  static readonly labelSecondary: string = 'rgba(60, 60, 67, 0.6)';
  /** 三级文字 / 图标色。 */
  static readonly gray: string = '#8E8E93';
  /** 分组分隔线。 */
  static readonly separator: string = 'rgba(60, 60, 67, 0.29)';
  /** 输入框填充色。 */
  static readonly fill: string = '#E9E9EB';

  /** 系统色。 */
  static readonly blue: string = '#007AFF';
  static readonly green: string = '#34C759';
  static readonly red: string = '#FF3B30';
  static readonly orange: string = '#FF9500';
  static readonly yellow: string = '#FFCC00';
  static readonly purple: string = '#AF52DE';
  static readonly teal: string = '#5AC8FA';
  static readonly pink: string = '#FF2D55';
  static readonly indigo: string = '#5856D6';

  /** 控制台（深色卡片）。 */
  static readonly consoleBg: string = '#1C1C1E';
  static readonly consoleDivider: string = 'rgba(255, 255, 255, 0.1)';
  static readonly consoleTime: string = '#8E8E93';
  static readonly consoleText: string = '#D1D1D6';
  static readonly consoleOk: string = '#30D158';
  static readonly consoleErr: string = '#FF453A';
  static readonly consoleWarn: string = '#FF9F0A';

  static readonly radius: number = 12;
  static readonly cardRadius: number = 16;
}
