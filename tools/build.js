#!/usr/bin/env node

/**
 * Simple build script for the browser extension
 * Validates files and creates a distribution-ready version
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

// Files to include in the build
const BUILD_FILES = [
  'manifest.json',
  'popup.html',
  'test.html',
  'copy_2.png',
  'css/',
  'fonts/',
  'js/',
  'src/'
];

// Validation functions
function validateManifest() {
  const manifestPath = path.join(projectRoot, 'manifest.json');
  
  if (!fs.existsSync(manifestPath)) {
    throw new Error('manifest.json not found');
  }
  
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    
    if (!manifest.name || !manifest.version || !manifest.manifest_version) {
      throw new Error('Invalid manifest.json: missing required fields');
    }
    
    if (manifest.manifest_version !== 3) {
      throw new Error('Manifest version must be 3');
    }
    
    console.log('✓ manifest.json is valid');
    return true;
  } catch (error) {
    throw new Error(`Invalid manifest.json: ${error.message}`);
  }
}

function validateRequiredFiles() {
  const requiredFiles = [
    'popup.html',
    'src/constants/config.js',
    'src/core/Logger.js',
    'src/core/EventBus.js',
    'src/services/StorageService.js',
    'src/services/ClipboardService.js',
    'src/services/ValidationService.js'
  ];
  
  for (const file of requiredFiles) {
    const filePath = path.join(projectRoot, file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Required file missing: ${file}`);
    }
  }
  
  console.log('✓ All required files present');
  return true;
}

function validatePackageJson() {
  const packagePath = path.join(projectRoot, 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    console.warn('⚠ package.json not found, but not required');
    return true;
  }
  
  try {
    const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    if (!pkg.name || !pkg.version) {
      throw new Error('Invalid package.json: missing name or version');
    }
    
    console.log('✓ package.json is valid');
    return true;
  } catch (error) {
    throw new Error(`Invalid package.json: ${error.message}`);
  }
}

function createDistDirectory() {
  const distPath = path.join(projectRoot, 'dist');
  
  // Remove existing dist directory
  if (fs.existsSync(distPath)) {
    fs.rmSync(distPath, { recursive: true, force: true });
  }
  
  // Create new dist directory
  fs.mkdirSync(distPath, { recursive: true });
  console.log('✓ Distribution directory created');
  
  return distPath;
}

function copyFiles(distPath) {
  for (const file of BUILD_FILES) {
    const srcPath = path.join(projectRoot, file);
    const destPath = path.join(distPath, file);
    
    if (fs.existsSync(srcPath)) {
      if (fs.statSync(srcPath).isDirectory()) {
        copyDirectory(srcPath, destPath);
      } else {
        // Create destination directory if needed
        const destDir = path.dirname(destPath);
        if (!fs.existsSync(destDir)) {
          fs.mkdirSync(destDir, { recursive: true });
        }
        
        fs.copyFileSync(srcPath, destPath);
      }
      console.log(`✓ Copied ${file}`);
    } else {
      console.warn(`⚠ File not found: ${file}`);
    }
  }
}

function copyDirectory(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Main build function
function build() {
  console.log('🚀 Starting build process...\n');
  
  try {
    // Validation
    validateManifest();
    validateRequiredFiles();
    validatePackageJson();
    
    console.log('\n✅ All validations passed!\n');
    
    // Build
    const distPath = createDistDirectory();
    copyFiles(distPath);
    
    console.log('\n🎉 Build completed successfully!');
    console.log(`📦 Distribution ready in: ${distPath}`);
    
    // Show build info
    const manifest = JSON.parse(
      fs.readFileSync(path.join(distPath, 'manifest.json'), 'utf8')
    );
    
    console.log('\n📋 Build info:');
    console.log(`   Name: ${manifest.name}`);
    console.log(`   Version: ${manifest.version}`);
    console.log(`   Manifest Version: ${manifest.manifest_version}`);
    
  } catch (error) {
    console.error('\n❌ Build failed:', error.message);
    process.exit(1);
  }
}

// Run build
if (import.meta.url === `file://${process.argv[1]}`) {
  build();
}

export { build };
