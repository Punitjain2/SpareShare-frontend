import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import WebView, {WebViewMessageEvent} from 'react-native-webview';

type TerminalViewProps = {
  output: string;
  onInput: (input: string) => void;
};

export default function TerminalView({
  output,
  onInput,
}: TerminalViewProps) {
  const webViewRef = useRef<WebView>(null);
  const previousOutputLength = useRef(0);
  const [webViewReady, setWebViewReady] = useState(false);

  const html = `
<!DOCTYPE html>
<html>

<head>

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, maximum-scale=1.0"
/>

<style>

html,
body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: #050708;
  overflow: hidden;
}

body {
  display: flex;
}

#terminal {
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.xterm {
  width: 100%;
  height: 100%;
  padding: 8px;
  box-sizing: border-box;
}

.xterm-viewport {
  background: #050708 !important;
}

.xterm-screen {
  width: 100% !important;
}
#terminal {
  width: 100%;
  height: 100%;
}

</style>

</head>

<body>

<div id="terminal"></div>

<script src="file:///android_asset/xterm.bundle.js"></script>

<script>

try {

  if (typeof Xterm === 'undefined') {

    document.body.innerHTML =
      '<div style="color:white;padding:20px;font-family:monospace">' +
      'ERROR: xterm.js did not load' +
      '</div>';

  } else {

    const terminal = new Xterm.Terminal({
      cursorBlink: true,

      fontSize: 14,

      fontFamily:
        'monospace',

      lineHeight: 1.2,

      scrollback: 5000,

      convertEol: true,

      theme: {
        background: '#050708',
        foreground: '#d7e2d8',
        cursor: '#ffffff'
      }
    });

    terminal.open(
      document.getElementById('terminal')
    );

    terminal.focus();

    terminal.write('LOCAL XTERM IS WORKING');
    terminal.write('\\r\\n');
    terminal.write('Android Asset Test');
    terminal.write('\\r\\n');
    terminal.write('# ');

    terminal.onData(function(data) {

      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'input',
          data: data
        })
      );

    });

    window.writeTerminal = function(data) {

      terminal.write(data);

    };

    window.focusTerminal = function() {

      terminal.focus();

    };

    window.ReactNativeWebView.postMessage(
      JSON.stringify({
        type: 'ready'
      })
    );

  }

} catch (error) {

  document.body.innerHTML =
    '<div style="color:red;padding:20px;font-family:monospace">' +
    'XTERM ERROR: ' +
    error +
    '</div>';

}

</script>

</body>
</html>
`;

  useEffect(() => {
    if (!webViewReady) {
      return;
    }

    if (!output) {
      return;
    }

    const newOutput =
      output.substring(previousOutputLength.current);

    previousOutputLength.current =
      output.length;

    if (!newOutput) {
      return;
    }

    const escaped =
      JSON.stringify(newOutput);

    webViewRef.current?.injectJavaScript(`
      if (window.writeTerminal) {
        window.writeTerminal(${escaped});
      }

      true;
    `);
  }, [output, webViewReady]);

  const handleMessage = (
    event: WebViewMessageEvent,
  ) => {
    try {
      const message =
        JSON.parse(event.nativeEvent.data);

      if (message.type === 'ready') {
        console.log('LOCAL XTERM READY');
        setWebViewReady(true);
        return;
      }

      if (message.type === 'input') {
        console.log(
          'XTERM INPUT:',
          JSON.stringify(message.data),
        );

        onInput(message.data);
      }
    } catch (error) {
      console.log(
        'WEBVIEW MESSAGE ERROR:',
        error,
      );
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{html}}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        onMessage={handleMessage}
        scrollEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 360,
    width: '100%',
    backgroundColor: '#050708',
    borderRadius: 9,
    overflow: 'hidden',
  },

  webview: {
    flex: 1,
    backgroundColor: '#050708',
  },
});
