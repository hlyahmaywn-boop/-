import mqtt, { type MqttClient } from "mqtt";

/**
 * ارتباط بلادرنگ چنددستگاهی از طریق MQTT روی WebSocket.
 * هر لابی با کدش یک فضای نام جدا دارد:
 *   in          ← پیام‌های بازیکنان به میزبان (ورود، درخواست عملیات)
 *   view/<pid>  ← نمای امن و پنهان‌سازی‌شده‌ی هر بازیکن (توسط میزبان)
 */
const BROKER = "wss://broker.hivemq.com:8884/mqtt";

export type NetStatus = "off" | "connecting" | "online" | "offline";

export interface NetConn {
  sendIn: (msg: unknown) => void;
  sendView: (pid: string, msg: unknown) => void;
  close: () => void;
}

export function connectNet(opts: {
  code: string;
  role: "host" | "client";
  pid: string;
  onStatus: (s: NetStatus) => void;
  onMessage: (kind: "in" | "view", data: any) => void;
}): NetConn {
  const base = `golyapooch/v1/${opts.code}`;
  const client: MqttClient = mqtt.connect(BROKER, {
    clientId: "gyp_" + opts.pid + "_" + Math.random().toString(16).slice(2, 6),
    clean: true,
    reconnectPeriod: 2500,
    connectTimeout: 12000,
    keepalive: 30,
  });
  opts.onStatus("connecting");
  const topic = opts.role === "host" ? `${base}/in` : `${base}/view/${opts.pid}`;
  client.on("connect", () => {
    client.subscribe(topic, { qos: 0 }, () => opts.onStatus("online"));
  });
  client.on("reconnect", () => opts.onStatus("connecting"));
  client.on("close", () => opts.onStatus("offline"));
  client.on("offline", () => opts.onStatus("offline"));
  client.on("error", () => opts.onStatus("offline"));
  client.on("message", (t, payload) => {
    try {
      const data = JSON.parse(payload.toString());
      opts.onMessage(t.endsWith("/in") ? "in" : "view", data);
    } catch {
      /* نادیده */
    }
  });
  return {
    sendIn: (msg) => {
      if (client.connected) client.publish(`${base}/in`, JSON.stringify(msg), { qos: 0 });
    },
    sendView: (pid, msg) => {
      if (client.connected) client.publish(`${base}/view/${pid}`, JSON.stringify(msg), { qos: 0, retain: true });
    },
    close: () => {
      try {
        client.end(true);
      } catch {
        /* نادیده */
      }
    },
  };
}
