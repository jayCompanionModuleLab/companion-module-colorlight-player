const path = require('node:path')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')

function ensureDir(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true })
	}
}

function ensureJunction(linkPath, targetPath) {
	if (fs.existsSync(linkPath)) return
	ensureDir(path.dirname(linkPath))
	fs.symlinkSync(targetPath, linkPath, 'junction')
}

;(async () => {
	const zxCore = pathToFileURL(
		path.join(process.cwd(), 'node_modules', 'zx', 'build', 'core.js')
	).href
	const { defaults } = await import(zxCore)

	if (process.platform === 'win32') {
		const zxUtil = pathToFileURL(
			path.join(process.cwd(), 'node_modules', 'zx', 'build', 'util.js')
		).href
		const { quotePowerShell } = await import(zxUtil)
		// Avoid selecting the Windows WSL launcher (bash.exe) as shell.
		defaults.shell = 'powershell.exe'
		defaults.quote = quotePowerShell
		defaults.prefix = ''
		process.env.YARN_IGNORE_ENGINES = '1'
		defaults.env = process.env

		// companion-module-build executes from tools dir; make sure webpack
		// can be resolved from both possible nested node_modules locations.
		const rootNodeModules = path.join(process.cwd(), 'node_modules')
		const rootWebpack = path.join(rootNodeModules, 'webpack')
		const rootWebpackCli = path.join(rootNodeModules, 'webpack-cli')

		if (fs.existsSync(rootWebpack)) {
			ensureJunction(
				path.join(rootNodeModules, '@companion-module', 'tools', 'node_modules', 'webpack'),
				rootWebpack
			)
			ensureJunction(
				path.join(rootNodeModules, '@companion-module', 'node_modules', 'webpack'),
				rootWebpack
			)
		}

		if (fs.existsSync(rootWebpackCli)) {
			ensureJunction(
				path.join(rootNodeModules, '@companion-module', 'tools', 'node_modules', 'webpack-cli'),
				rootWebpackCli
			)
			ensureJunction(
				path.join(rootNodeModules, '@companion-module', 'node_modules', 'webpack-cli'),
				rootWebpackCli
			)
		}
	}

	const buildScript = path.join(
		process.cwd(),
		'node_modules',
		'@companion-module',
		'tools',
		'scripts',
		'build.js'
	)
	await import(pathToFileURL(buildScript).href)
})().catch((error) => {
	console.error(error)
	process.exit(1)
})
