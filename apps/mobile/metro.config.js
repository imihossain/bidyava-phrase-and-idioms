// Metro config: resolve the workspace package `@phrase/shared` (../../packages/shared)
// without making apps/mobile part of the pnpm workspace.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, "../../packages/shared");

const config = getDefaultConfig(projectRoot);

// Watch the shared package so edits there hot-reload here.
config.watchFolders = [...(config.watchFolders ?? []), sharedRoot];

// Only ever resolve node_modules from the mobile app (packages/shared has pnpm symlinks).
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, "node_modules")];

const SHARED_ENTRIES = {
  "@phrase/shared": "src/index.ts",
  "@phrase/shared/copy": "src/copy.ts",
  "@phrase/shared/share": "src/share.ts",
  "@phrase/shared/api": "src/api/index.ts",
};

const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = defaultResolve ?? context.resolveRequest;
  if (SHARED_ENTRIES[moduleName]) {
    return { type: "sourceFile", filePath: path.join(sharedRoot, SHARED_ENTRIES[moduleName]) };
  }
  if (moduleName.startsWith("@phrase/shared/copy/")) {
    return { type: "sourceFile", filePath: path.join(sharedRoot, "copy", moduleName.slice("@phrase/shared/copy/".length)) };
  }
  // Bare imports from inside packages/shared (e.g. "zod") resolve from apps/mobile/node_modules.
  const fromShared = context.originModulePath.startsWith(sharedRoot + path.sep);
  if (fromShared && !moduleName.startsWith(".") && !path.isAbsolute(moduleName)) {
    return resolve(
      { ...context, originModulePath: path.join(projectRoot, "package.json") },
      moduleName,
      platform,
    );
  }
  return resolve(context, moduleName, platform);
};

module.exports = config;
