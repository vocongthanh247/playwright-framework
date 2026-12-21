import type {
  AllocatedDevice,
  AllocationCriteria,
  AppInfo,
  ConnectionConfig,
  DeviceInfo,
  HardwareButton,
  MobilewrightDriver,
  Orientation,
  Platform,
  RecordingResult,
  ScreenSize,
  Session,
  SwipeDirection,
  SwipeOptions,
  ViewNode,
} from '@mobilewright/protocol';

function hitTest(nodes: ViewNode[], x: number, y: number): ViewNode | undefined {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    if (!node.isVisible) continue;
    const childHit = hitTest(node.children ?? [], x, y);
    if (childHit) return childHit;
    const b = node.bounds;
    if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) {
      return node;
    }
  }
  return undefined;
}

/**
 * Self-contained in-memory `MobilewrightDriver` for framework contract verification.
 * Enables deterministic testing of `Screen`, `Locator`, `BaseScreen`, `BaseMobileComponent`,
 * gestures, and interactions without physical devices or product applications.
 */
export class FakeMobileDriver implements MobilewrightDriver {
  nodes: ViewNode[];
  focusedNode?: ViewNode;
  readonly taps: Array<{ x: number; y: number; identifier?: string }> = [];
  readonly swipes: Array<{ direction: SwipeDirection; opts?: SwipeOptions }> = [];
  readonly buttonsPressed: HardwareButton[] = [];
  readonly installedApps = new Map<string, AppInfo>();
  readonly clearedApps: string[] = [];
  readonly launchedApps: string[] = [];
  readonly terminatedApps: string[] = [];
  onTapNode?: (node: ViewNode) => void;
  onSwipe?: (direction: SwipeDirection, opts?: SwipeOptions) => void;

  constructor(
    initialNodes: ViewNode[] = [],
    private readonly platform: Platform = 'android',
    private readonly screenSizeValue: ScreenSize = { width: 390, height: 844, scale: 3 },
  ) {
    this.nodes = initialNodes;
  }

  async allocate(criteria: AllocationCriteria): Promise<AllocatedDevice> {
    return {
      deviceId: criteria.deviceId ?? 'fake-device-01',
      platform: criteria.platform ?? this.platform,
      driver: 'fake',
    };
  }

  async release(): Promise<void> {}

  async connect(config: ConnectionConfig): Promise<Session> {
    return {
      deviceId: config.deviceId ?? 'fake-device-01',
      platform: config.platform,
    };
  }

  async disconnect(): Promise<void> {}

  async applyDeviceSettings(): Promise<void> {}

  async getViewHierarchy(): Promise<ViewNode[]> {
    return this.nodes;
  }

  async tap(x: number, y: number): Promise<void> {
    const hit = hitTest(this.nodes, x, y);
    if (hit) {
      this.focusedNode = hit;
      this.taps.push({ x, y, identifier: hit.identifier ?? hit.resourceId ?? hit.label });
      this.onTapNode?.(hit);
    } else {
      this.taps.push({ x, y });
    }
  }

  async doubleTap(x: number, y: number): Promise<void> {
    await this.tap(x, y);
    await this.tap(x, y);
  }

  async longPress(x: number, y: number): Promise<void> {
    await this.tap(x, y);
  }

  async typeText(text: string): Promise<void> {
    if (this.focusedNode) {
      this.focusedNode.text = (this.focusedNode.text ?? '') + text;
      this.focusedNode.value = this.focusedNode.text;
    }
  }

  async pressKeys(): Promise<void> {}

  async fill(text: string): Promise<void> {
    if (this.focusedNode) {
      this.focusedNode.text = text;
      this.focusedNode.value = text;
    }
  }

  async swipe(direction: SwipeDirection, opts?: SwipeOptions): Promise<void> {
    this.swipes.push({ direction, opts });
    this.onSwipe?.(direction, opts);
  }

  async gesture(): Promise<void> {}

  async pressButton(button: HardwareButton): Promise<void> {
    this.buttonsPressed.push(button);
  }

  async screenshot(): Promise<Buffer> {
    return Buffer.from('fake-png-bytes');
  }

  async getScreenSize(): Promise<ScreenSize> {
    return this.screenSizeValue;
  }

  async getOrientation(): Promise<Orientation> {
    return 'portrait';
  }

  async setOrientation(): Promise<void> {}

  async setGeolocation(): Promise<void> {}

  async setFoldState(): Promise<void> {}

  async launchApp(bundleId: string): Promise<void> {
    this.launchedApps.push(bundleId);
  }

  async terminateApp(bundleId: string): Promise<void> {
    this.terminatedApps.push(bundleId);
  }

  async clearAppData(bundleId: string): Promise<void> {
    this.clearedApps.push(bundleId);
  }

  async listApps(): Promise<AppInfo[]> {
    return [...this.installedApps.values()];
  }

  async getForegroundApp(): Promise<AppInfo> {
    const last = this.launchedApps.at(-1) ?? 'com.example.app';
    return { bundleId: last };
  }

  async installApp(appPath: string): Promise<void> {
    const inferredId = appPath.includes('companion') ? 'com.example.companion' : 'com.example.app';
    this.installedApps.set(inferredId, { bundleId: inferredId, version: '1.0.0' });
  }

  async uninstallApp(bundleId: string): Promise<void> {
    this.installedApps.delete(bundleId);
  }

  async listDevices(): Promise<DeviceInfo[]> {
    return [
      {
        id: 'fake-device-01',
        name: 'Fake Device',
        platform: this.platform,
        type: 'emulator',
        state: 'online',
      },
    ];
  }

  async openUrl(): Promise<void> {}

  async startRecording(): Promise<void> {}

  async stopRecording(): Promise<RecordingResult> {
    return { status: 'stopped', duration: 1 };
  }

  async isKeyboardVisible(): Promise<boolean> {
    return false;
  }

  async hideKeyboard(): Promise<void> {}
}
