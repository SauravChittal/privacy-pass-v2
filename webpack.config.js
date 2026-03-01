const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const webpack = require('webpack')

module.exports = {
  mode: 'development',
  devtool: 'cheap-module-source-map',

  entry: {
    popup: './src/popup.js',
    background: './src/background.js',
  },

  resolve: {
    fallback: {
      "buffer": require.resolve("buffer/"),
      "stream": require.resolve("stream-browserify"),
      "process": require.resolve("process/browser.js"),
      "assert": require.resolve("assert/"),
    }
  },

  output: {
    filename: '[name].bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true,
    publicPath: '',
  },

  plugins: [
    new CopyPlugin({
      patterns: [
        { from: 'manifest.json', to: 'manifest.json' },
        { from: 'popup.html', to: 'popup.html' },
        { from: 'snarkjs.js', to: 'snarkjs.js'},
        { from: 'options.html', to: 'options.html' },
        { from: 'options.js', to: 'options.bundle.js' },
        {
          from: 'node_modules/@zk-email/sdk/assets',
          to: 'zk-assets',
        },
        {
          from: 'assets',
          to: 'assets'
        }
      ],
    }),
    new webpack.DefinePlugin({
        'process.browser': JSON.stringify(process.browser),
        'process.version': JSON.stringify(process.version)
    }),
    new webpack.ProvidePlugin({
      Buffer: ['buffer', 'Buffer'],
      process: 'process/browser.js',
    }),
  ],
}; 