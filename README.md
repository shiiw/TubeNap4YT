# TubeNap4YT

[English](#english) | [日本語](#日本語)

---

## English

**TubeNap4YT** is a lightweight Chrome extension that automatically switches paused (or ended) YouTube video tabs to an ultra-light suspended screen after a configurable idle delay (default: **3 minutes**).

Because it navigates the tab to a local standby page rather than relying solely on `chrome.tabs.discard`, it reliably unloads **both active and background tabs**. This frees memory and cleanly terminates active YouTube/DRM playback sessions on your PC, helping prevent concurrent stream / license limit errors when you continue watching on your phone or another device.

### Installation

1. Clone or download this repository.
2. Open `chrome://extensions/` in Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** in the top-left corner and select this project folder.

### Usage

- Open any YouTube video page (`/watch`, `/live/`, `/shorts/`). When playback is paused or ends, the timer starts automatically for that tab independently.
- After the configured delay (default: 3 minutes), the tab switches to a lightweight suspended screen (`💤 <Video Title>`).
- Click anywhere on the suspended screen (or press `Enter` / `Space`) to return to the video:
  - **Return to video** opens the video without the `t` parameter so YouTube can resume from your latest synced watch position (e.g., after watching further on mobile).
  - **Resume from paused time (MM:SS)** opens the video at the exact timestamp where it was paused on PC.
- Click the extension icon in the toolbar to toggle auto-unload on/off, adjust the delay (`0.5`–`120` minutes), or switch the UI language (`Auto` / `日本語` / `English`).

### Lightweight & Low-Memory Design

- **Zero polling**: No `setInterval` loops—relies strictly on `<video>` `pause` / `play` / `ended` events.
- **Idle on non-video pages**: Does nothing on the YouTube homepage, search results, or subscriptions feed.
- **Event-driven Service Worker**: Uses `chrome.alarms` so the background worker sleeps automatically while waiting.
- **Minimal permissions**: Requires only `alarms` and `storage` (no `tabs` permission, no external network requests).

### License

MIT License — see [LICENSE](LICENSE) for details.

---

## 日本語

**TubeNap4YT** は、YouTube動画を一時停止（または再生終了）したまま設定時間（デフォルト：**3分**）が経過すると、超軽量な待機画面へ自動的に切り替えるChrome拡張機能です。

アクティブなタブであってもYouTubeページを確実にアンロードするため、PC側で視聴セッションやDRMライセンスが維持され続けるのを防ぎ、スマホ等で続きを見る際の同時視聴数制限（ライセンス違反エラー）を回避できます。

### Chromeへのインストール手順

1. このリポジトリをクローンまたはダウンロードする
2. Chromeで `chrome://extensions/` を開く
3. 右上の **「デベロッパー モード」** をオンにする
4. 左上の **「パッケージ化されていない拡張機能を読み込む」** をクリックし、このフォルダを選択する

### 使い方

- YouTubeの動画ページ（`/watch`, `/live/`, `/shorts/`）で動画を一時停止すると、タブごとに独立してタイマーが開始されます。
- 設定時間（デフォルト3分）が経過すると待機画面（`💤 動画タイトル`）に切り替わり、YouTubeのセッションとメモリを解放します。
- 待機画面はクリック（または `Enter` / `Space`）1回で元の動画に復帰します。
  - **元の動画に戻る**：`t` パラメータを外して開くため、スマホ側で進めた最新の視聴位置から再開しやすくなります。
  - **停止した位置 (MM:SS) から開く**：PC側で一時停止した時点の秒数から開きます。
- 拡張機能アイコンのポップアップから、機能のON/OFF、待機時間（`0.5`〜`120`分）、表示言語（`自動` / `日本語` / `English`）を変更できます。

### 省メモリ・低負荷のための設計

- **ポーリングなし**：`setInterval` 等を一切使わず、`<video>` の `pause` / `play` / `ended` イベントのみで動作します。
- **動画ページ以外では休止**：トップページや検索画面などでは監視処理を行いません。
- **イベント駆動Service Worker**：タイマー管理に `chrome.alarms` を使用しており、待機中もバックグラウンドは自動でスリープします。
- **最小権限**：`alarms` と `storage` のみ（`tabs` 権限や外部通信は一切使用しません）。

### ライセンス

MIT License — 詳細は [LICENSE](LICENSE) を参照してください。
