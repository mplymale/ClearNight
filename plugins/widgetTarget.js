// plugins/widgetTarget.js
//
// Adds the "ClearNightWidget" WidgetKit extension target to the Xcode project:
// its own Sources / Frameworks / Resources phases and Debug / Release build
// settings, a dependency from the app target, and an "Embed Foundation
// Extensions" phase that copies the built .appex into the app.
//
// Used two ways:
//   - by plugins/withSiriIntents.js on `expo prebuild` (ios/ is regenerated), and
//   - directly on the existing ios/ project:  node plugins/widgetTarget.js
//
// Everything is written with fixed object ids, so running it twice changes
// nothing. The Swift, Info.plist and entitlements live in
// plugins/ios-templates/widget/ and are copied to ios/ClearNightWidget/.

const fs = require('fs');
const path = require('path');

const WIDGET_NAME = 'ClearNightWidget';
const WIDGET_FILES = ['ClearNightWidget.swift', 'Info.plist', 'ClearNightWidget.entitlements'];
const WIDGET_MIN_IOS = '17.0'; // the spot picker (AppIntentConfiguration) needs iOS 17

// Fixed ids (24 hex chars), prefixed C17A so they are easy to spot in the project file.
const ID = {
  swiftRef: 'C17A00000000000000000001',
  plistRef: 'C17A00000000000000000002',
  entRef: 'C17A00000000000000000003',
  productRef: 'C17A00000000000000000004',
  group: 'C17A00000000000000000005',
  swiftBuild: 'C17A00000000000000000006',
  embedBuild: 'C17A00000000000000000007',
  sources: 'C17A00000000000000000008',
  frameworks: 'C17A00000000000000000009',
  resources: 'C17A0000000000000000000A',
  embedPhase: 'C17A0000000000000000000B',
  target: 'C17A0000000000000000000C',
  proxy: 'C17A0000000000000000000D',
  dependency: 'C17A0000000000000000000E',
  configDebug: 'C17A0000000000000000000F',
  configRelease: 'C17A00000000000000000010',
  configList: 'C17A00000000000000000011',
};

function copyWidgetFiles(projectRoot, iosRoot) {
  const src = path.join(projectRoot, 'plugins', 'ios-templates', 'widget');
  const dest = path.join(iosRoot, WIDGET_NAME);
  fs.mkdirSync(dest, { recursive: true });
  for (const f of WIDGET_FILES) fs.copyFileSync(path.join(src, f), path.join(dest, f));
}

function addWidgetTarget(project) {
  const objects = project.hash.project.objects;
  for (const section of ['PBXCopyFilesBuildPhase', 'PBXContainerItemProxy', 'PBXTargetDependency']) {
    objects[section] = objects[section] || {};
  }
  if (objects.PBXNativeTarget[ID.target]) return false; // already added

  const projectUuid = Object.keys(objects.PBXProject).find((k) => !k.endsWith('_comment'));
  const pbxProject = objects.PBXProject[projectUuid];
  const appTargetUuid = pbxProject.targets[0].value;
  const appTarget = objects.PBXNativeTarget[appTargetUuid];
  const appName = appTarget.name;

  // Version, team and bundle id follow the app target so they can never drift apart.
  const appConfigIds = objects.XCConfigurationList[appTarget.buildConfigurationList].buildConfigurations.map((c) => c.value);
  const appSettings = objects.XCBuildConfiguration[appConfigIds[0]].buildSettings;
  const unquote = (v) => String(v).replace(/^"|"$/g, '');
  const bundleId = `${unquote(appSettings.PRODUCT_BUNDLE_IDENTIFIER)}.widget`;

  const put = (section, id, value, comment) => {
    objects[section][id] = value;
    objects[section][`${id}_comment`] = comment;
  };

  // Files
  put('PBXFileReference', ID.swiftRef, { isa: 'PBXFileReference', fileEncoding: 4, lastKnownFileType: 'sourcecode.swift', path: 'ClearNightWidget.swift', sourceTree: '"<group>"' }, 'ClearNightWidget.swift');
  put('PBXFileReference', ID.plistRef, { isa: 'PBXFileReference', fileEncoding: 4, lastKnownFileType: 'text.plist.xml', path: 'Info.plist', sourceTree: '"<group>"' }, 'Info.plist');
  put('PBXFileReference', ID.entRef, { isa: 'PBXFileReference', fileEncoding: 4, lastKnownFileType: 'text.plist.entitlements', path: 'ClearNightWidget.entitlements', sourceTree: '"<group>"' }, 'ClearNightWidget.entitlements');
  put('PBXFileReference', ID.productRef, { isa: 'PBXFileReference', explicitFileType: '"wrapper.app-extension"', includeInIndex: 0, path: `${WIDGET_NAME}.appex`, sourceTree: 'BUILT_PRODUCTS_DIR' }, `${WIDGET_NAME}.appex`);

  put('PBXGroup', ID.group, {
    isa: 'PBXGroup',
    children: [
      { value: ID.swiftRef, comment: 'ClearNightWidget.swift' },
      { value: ID.plistRef, comment: 'Info.plist' },
      { value: ID.entRef, comment: 'ClearNightWidget.entitlements' },
    ],
    path: WIDGET_NAME,
    sourceTree: '"<group>"',
  }, WIDGET_NAME);
  objects.PBXGroup[pbxProject.mainGroup].children.push({ value: ID.group, comment: WIDGET_NAME });
  objects.PBXGroup[pbxProject.productRefGroup].children.push({ value: ID.productRef, comment: `${WIDGET_NAME}.appex` });

  // Build files + phases
  put('PBXBuildFile', ID.swiftBuild, { isa: 'PBXBuildFile', fileRef: ID.swiftRef, fileRef_comment: 'ClearNightWidget.swift' }, 'ClearNightWidget.swift in Sources');
  put('PBXBuildFile', ID.embedBuild, { isa: 'PBXBuildFile', fileRef: ID.productRef, fileRef_comment: `${WIDGET_NAME}.appex`, settings: { ATTRIBUTES: ['RemoveHeadersOnCopy'] } }, `${WIDGET_NAME}.appex in Embed Foundation Extensions`);

  put('PBXSourcesBuildPhase', ID.sources, { isa: 'PBXSourcesBuildPhase', buildActionMask: 2147483647, files: [{ value: ID.swiftBuild, comment: 'ClearNightWidget.swift in Sources' }], runOnlyForDeploymentPostprocessing: 0 }, 'Sources');
  put('PBXFrameworksBuildPhase', ID.frameworks, { isa: 'PBXFrameworksBuildPhase', buildActionMask: 2147483647, files: [], runOnlyForDeploymentPostprocessing: 0 }, 'Frameworks');
  put('PBXResourcesBuildPhase', ID.resources, { isa: 'PBXResourcesBuildPhase', buildActionMask: 2147483647, files: [], runOnlyForDeploymentPostprocessing: 0 }, 'Resources');
  put('PBXCopyFilesBuildPhase', ID.embedPhase, {
    isa: 'PBXCopyFilesBuildPhase',
    buildActionMask: 2147483647,
    dstPath: '""',
    dstSubfolderSpec: 13, // PlugIns
    files: [{ value: ID.embedBuild, comment: `${WIDGET_NAME}.appex in Embed Foundation Extensions` }],
    name: '"Embed Foundation Extensions"',
    runOnlyForDeploymentPostprocessing: 0,
  }, 'Embed Foundation Extensions');

  // Build settings
  const common = {
    CLANG_ENABLE_MODULES: 'YES',
    CODE_SIGN_ENTITLEMENTS: `${WIDGET_NAME}/ClearNightWidget.entitlements`,
    CODE_SIGN_STYLE: 'Automatic',
    CURRENT_PROJECT_VERSION: appSettings.CURRENT_PROJECT_VERSION,
    GENERATE_INFOPLIST_FILE: 'NO',
    INFOPLIST_FILE: `${WIDGET_NAME}/Info.plist`,
    IPHONEOS_DEPLOYMENT_TARGET: WIDGET_MIN_IOS,
    LD_RUNPATH_SEARCH_PATHS: ['"$(inherited)"', '"@executable_path/Frameworks"', '"@executable_path/../../Frameworks"'],
    MARKETING_VERSION: appSettings.MARKETING_VERSION,
    PRODUCT_BUNDLE_IDENTIFIER: bundleId,
    PRODUCT_NAME: '"$(TARGET_NAME)"',
    SKIP_INSTALL: 'YES',
    SWIFT_EMIT_LOC_STRINGS: 'YES',
    SWIFT_VERSION: '5.0',
    TARGETED_DEVICE_FAMILY: appSettings.TARGETED_DEVICE_FAMILY || 1,
  };
  if (appSettings.DEVELOPMENT_TEAM) common.DEVELOPMENT_TEAM = appSettings.DEVELOPMENT_TEAM;
  put('XCBuildConfiguration', ID.configDebug, {
    isa: 'XCBuildConfiguration',
    buildSettings: { ...common, DEBUG_INFORMATION_FORMAT: 'dwarf', SWIFT_ACTIVE_COMPILATION_CONDITIONS: 'DEBUG', SWIFT_OPTIMIZATION_LEVEL: '"-Onone"' },
    name: 'Debug',
  }, 'Debug');
  put('XCBuildConfiguration', ID.configRelease, {
    isa: 'XCBuildConfiguration',
    buildSettings: { ...common, COPY_PHASE_STRIP: 'NO', DEBUG_INFORMATION_FORMAT: '"dwarf-with-dsym"', SWIFT_OPTIMIZATION_LEVEL: '"-O"' },
    name: 'Release',
  }, 'Release');
  put('XCConfigurationList', ID.configList, {
    isa: 'XCConfigurationList',
    buildConfigurations: [{ value: ID.configDebug, comment: 'Debug' }, { value: ID.configRelease, comment: 'Release' }],
    defaultConfigurationIsVisible: 0,
    defaultConfigurationName: 'Release',
  }, `Build configuration list for PBXNativeTarget "${WIDGET_NAME}"`);

  // The target itself
  put('PBXNativeTarget', ID.target, {
    isa: 'PBXNativeTarget',
    buildConfigurationList: ID.configList,
    buildConfigurationList_comment: `Build configuration list for PBXNativeTarget "${WIDGET_NAME}"`,
    buildPhases: [
      { value: ID.sources, comment: 'Sources' },
      { value: ID.frameworks, comment: 'Frameworks' },
      { value: ID.resources, comment: 'Resources' },
    ],
    buildRules: [],
    dependencies: [],
    name: WIDGET_NAME,
    productName: WIDGET_NAME,
    productReference: ID.productRef,
    productReference_comment: `${WIDGET_NAME}.appex`,
    productType: '"com.apple.product-type.app-extension"',
  }, WIDGET_NAME);
  pbxProject.targets.push({ value: ID.target, comment: WIDGET_NAME });
  pbxProject.attributes = pbxProject.attributes || {};
  pbxProject.attributes.TargetAttributes = pbxProject.attributes.TargetAttributes || {};
  pbxProject.attributes.TargetAttributes[ID.target] = { CreatedOnToolsVersion: '26.0' };

  // App target: build the widget first, then embed it.
  put('PBXContainerItemProxy', ID.proxy, {
    isa: 'PBXContainerItemProxy',
    containerPortal: projectUuid,
    containerPortal_comment: 'Project object',
    proxyType: 1,
    remoteGlobalIDString: ID.target,
    remoteInfo: WIDGET_NAME,
  }, 'PBXContainerItemProxy');
  put('PBXTargetDependency', ID.dependency, {
    isa: 'PBXTargetDependency',
    target: ID.target,
    target_comment: WIDGET_NAME,
    targetProxy: ID.proxy,
    targetProxy_comment: 'PBXContainerItemProxy',
  }, 'PBXTargetDependency');
  appTarget.dependencies = appTarget.dependencies || [];
  appTarget.dependencies.push({ value: ID.dependency, comment: 'PBXTargetDependency' });

  // Embed right after the app's Resources phase, ahead of the script phases
  // (bundling, CocoaPods). Placed after them, Xcode reports a dependency
  // cycle between the embed step and those scripts.
  const phases = appTarget.buildPhases;
  const resourcesIndex = phases.findIndex((p) => p.comment === 'Resources');
  const at = resourcesIndex >= 0 ? resourcesIndex + 1 : phases.length;
  phases.splice(at, 0, { value: ID.embedPhase, comment: 'Embed Foundation Extensions' });

  return { appName, bundleId };
}

module.exports = { addWidgetTarget, copyWidgetFiles, WIDGET_NAME, WIDGET_FILES };

// Run directly: apply to the ios/ folder that is already on disk.
if (require.main === module) {
  const xcode = require('xcode');
  const projectRoot = path.resolve(__dirname, '..');
  const iosRoot = path.join(projectRoot, 'ios');
  const pbxDir = fs.readdirSync(iosRoot).find((d) => d.endsWith('.xcodeproj'));
  const pbxPath = path.join(iosRoot, pbxDir, 'project.pbxproj');
  const project = xcode.project(pbxPath);
  project.parseSync();
  copyWidgetFiles(projectRoot, iosRoot);
  const result = addWidgetTarget(project);
  if (!result) {
    console.log('Widget target already present; source files refreshed.');
  } else {
    fs.copyFileSync(pbxPath, `${pbxPath}.before-widget`);
    fs.writeFileSync(pbxPath, project.writeSync());
    console.log(`Added ${WIDGET_NAME} (${result.bundleId}) to ${pbxDir}. Backup: project.pbxproj.before-widget`);
  }
}
