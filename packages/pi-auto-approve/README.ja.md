# pi-auto-approve

[English](README.md)

[`@gotgenes/pi-permission-system`](https://github.com/gotgenes/pi-packages/tree/main/packages/pi-permission-system) の標準自動承認モードを、グローバル設定で起動時に有効化する補助拡張です。権限管理システムやサンドボックスを置き換えるものではありません。

## 前提

- Pi 1.0.0 以降の CLI またはグローバル拡張を読み込む SDK ホスト。
- 標準の `/permission-system:auto-approve on` コマンドを持つ本家の `@gotgenes/pi-permission-system`（45.x 以降）を Pi の npm パッケージ管理でグローバルインストール済み。

公開後のインストール:

```sh
pi install npm:@gotgenes/pi-permission-system
pi install npm:@j1nn0/pi-auto-approve
```

リポジトリをクローン済みなら、公開前でもパッケージのディレクトリをインストールできます。

```sh
pi install ./packages/pi-auto-approve
```

## 設定

`~/.pi/agent/extensions/pi-auto-approve/config.json` を作成します。`PI_CODING_AGENT_DIR` を指定している場合はそのディレクトリを基準とします。

```json
{
  "autoApproveOnStart": true
}
```

Pi、または pi-web などの SDK ホストのプロセスを再起動してください。未作成、false、不正な設定、読み込み失敗時は無効です。グローバル設定をプロセスの初回読み込み時に一度だけ読み込みます。途中の設定変更は再起動するまで反映されません。新規、再開、分岐、リロード後のセッションでは、保持している設定をセッション開始時に適用します。

本家のグローバル npm パッケージに標準コマンドが登録されていることを確認し、Pi の公開コマンド実行 API から起動します。CLI フラグ、Authorizer Chain の追加、非公開 API は使いません。プロジェクト単位の本家インストール、ローカル版、代替フォーク、コマンドの競合は対象外です。

## 動作

- 自分の ask と、サブエージェントから転送された ask を標準自動承認の対象にします。
- 明示的な deny、先行する Authorizer Chain の判定、自己保護は本家の判定に従います。unrestricted モードは有効にしません。
- 状態表示、標準の切り替えコマンド、監査ログは本家のものを使用します。設定からの起動も標準コマンドとして記録されます。
- `/permission-system:auto-approve off` で当該セッション中は無効化できます。補助拡張が途中で勝手に再有効化することはありません。
- 永続的に無効化するには設定を false に変更、または削除してホストのプロセスを再起動してください。
- 補助拡張の設定ファイルとインストール先へのエージェントからの書き込みを、既存の権限設定の明示的な path deny などで保護してください。JSON 設定は OS レベルのセキュリティ境界ではなく、新規プロセスでは変更済みの設定が読まれ得ます。補助拡張自身は権限設定を書き換えません。
- SDK ホストは Pi 標準のコマンド実行を提供する必要があります。コマンドがない、または競合している場合は警告を出し、モデルにテキストを送信しません。転送対象やヘッドレス動作は本家とホストに依存します。

関連: [gotgenes/pi-packages#1157](https://github.com/gotgenes/pi-packages/issues/1157)

## ライセンス

MIT
