# Kifu Comment Lab Mobile (試作版)
Android / iOS 用 Expo アプリ。既存 Web 版を WebView で表示し、初回ロード5秒タイムアウト・通信エラー時に端末内画面へ切替。手動再接続可能。
```sh
cd mobile
npm install
npm test
npx expo start
```
Android: npm run android（Android SDK必要）。iOS: npm run ios（macOS/Xcode必要）。
オフラインでは UTF-8 の KIF・CSA・USI の基本的な指し手抽出と表記コメント、最後の解析棋譜の端末内保存に対応。Shift-JIS、KI2、合法手検証、盤面、評価値、やねうら王・水匠は未実装。AI評価を偽装しない。エンジン・評価関数のライセンス確認とネイティブ統合が次工程。Web側の報酬・投稿・課金機能とは独立し、オフライン結果を送信しない。
