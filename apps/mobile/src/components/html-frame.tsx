import { WebView } from 'react-native-webview';

/** Mostra um HTML pronto (certificado), sem scripts. */
export function HtmlFrame({ html }: { html: string }) {
  return <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled={false} scalesPageToFit scrollEnabled={false} style={{ backgroundColor: 'transparent' }} />;
}
