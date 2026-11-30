import fs from 'fs';
import path from 'path';

async function runMobileAndroidValidation() {
  console.log('>>> [Tests: Mobile Android Validation] Starting verification...');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (!condition) {
      console.error(`[FAIL] ${desc}`);
      throw new Error(`Assertion failed: ${desc}`);
    }
    console.log(`   [PASS] ${desc}`);
    passed++;
  }

  const projectRoot = process.cwd();
  const mobileManifestPath = path.join(projectRoot, 'mobile', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  const rootManifestPath = path.join(projectRoot, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  const manifestPath = fs.existsSync(mobileManifestPath) ? mobileManifestPath : rootManifestPath;
  const gradlePath = path.join(projectRoot, 'mobile', 'android', 'build.gradle.kts');
  const gradleRootPath = path.join(projectRoot, 'android', 'build.gradle.kts');
  const mobileReadmePath = path.join(projectRoot, 'mobile', 'android', 'README.md');

  // 1. Android Manifest presence
  assert(fs.existsSync(manifestPath), 'Android manifest exists at mobile/android/app/src/main/AndroidManifest.xml');

  // 2. Android Manifest content checks
  const manifestContent = fs.readFileSync(manifestPath, 'utf-8');
  assert(manifestContent.includes('cinevenue_partner'), 'Manifest configures cinevenue_partner application label');
  assert(manifestContent.includes('android.intent.action.MAIN'), 'Manifest declares MAIN activity action');
  assert(manifestContent.includes('android.intent.category.LAUNCHER'), 'Manifest declares LAUNCHER category');

  // 3. Android build files
  assert(fs.existsSync(gradlePath) || fs.existsSync(gradleRootPath), 'Android Gradle build configuration exists');

  // 4. Mobile documentation
  assert(fs.existsSync(mobileReadmePath), 'Mobile Android bridge documentation exists at mobile/android/README.md');

  console.log(`>>> [Tests: Mobile Android Validation] Passed ${passed}/${total} checks.\n`);
}

runMobileAndroidValidation().catch(err => {
  console.error(err);
  process.exit(1);
});
