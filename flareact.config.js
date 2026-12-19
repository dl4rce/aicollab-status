module.exports = {
  webpack: (config, options) => {
    if (!options.dev && !options.isServer) {
      config.output.filename = ({ chunk }) =>
        chunk.name === 'webpack' ? 'webpack.js' : '[name].[contenthash].js'
    }

    config.module.rules.push({
      test: /\.ya?ml$/,
      type: 'json',
      use: 'yaml-loader',
    })

    return config
  },
}
