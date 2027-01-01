const fs = require('node:fs');
const path = require('node:path');

const project = path.resolve(__dirname, '..');
const gradlePath = path.join(project, 'android', 'app', 'build.gradle');
const keyPath = path.join(project, '.release-signing', 'revital-release.keystore');
const credentialsPath = path.join(project, '.release-signing', 'credentials.json');

if (!fs.existsSync(gradlePath)) throw new Error('Generate the Android project with Expo prebuild first.');
if (!fs.existsSync(keyPath) || !fs.existsSync(credentialsPath)) {
  throw new Error('The release signing key and credentials are required in .release-signing.');
}

let gradle = fs.readFileSync(gradlePath, 'utf8');
if (gradle.includes('def releaseCredentialsFile = ')) {
  if (!gradle.includes('signingConfig signingConfigs.release')) {
    throw new Error('Release signing is only partially configured. Inspect android/app/build.gradle.');
  }
  console.log('Release signing is already configured.');
  process.exit(0);
}
const anchor = 'def projectRoot = rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()';
if (!gradle.includes(anchor)) throw new Error('Unable to locate the Android project root setting.');
gradle = gradle.replace(anchor, anchor + `
def releaseCredentialsFile = new File(projectRoot, ".release-signing/credentials.json")
def releaseCredentials = releaseCredentialsFile.exists() ? new groovy.json.JsonSlurper().parse(releaseCredentialsFile) : null`);

const signingAnchor = '    signingConfigs {';
if (!gradle.includes(signingAnchor)) throw new Error('Unable to locate Android signing configuration.');
gradle = gradle.replace(signingAnchor, `    signingConfigs {
        release {
            if (releaseCredentials) {
                storeFile new File(projectRoot, ".release-signing/revital-release.keystore")
                storePassword releaseCredentials.storePassword
                keyAlias releaseCredentials.keyAlias
                keyPassword releaseCredentials.keyPassword
            }
        }`);
const releaseBuild = /(release\s*\{\s*(?:(?:\/\/[^\r\n]*\r?\n)\s*)*)signingConfig signingConfigs\.debug/;
if (!releaseBuild.test(gradle)) throw new Error('Unable to locate the default release signing setting.');
gradle = gradle.replace(releaseBuild, '$1if (!releaseCredentials) throw new GradleException("Release signing credentials are missing")\n            signingConfig signingConfigs.release');
fs.writeFileSync(gradlePath, gradle);
console.log('Release signing configured.');
