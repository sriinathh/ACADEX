"""
Script to download UCI Student Performance dataset
Downloads from UCI ML Repository
"""

import os
import urllib.request
import zipfile

def download_uci_dataset():
    """Download and extract UCI Student Performance dataset"""
    
    # Create data directory
    os.makedirs('data', exist_ok=True)
    
    # UCI dataset URL
    url = "https://archive.ics.uci.edu/static/public/320/student+performance.zip"
    zip_path = "data/student_performance.zip"
    
    print("📥 Downloading UCI Student Performance dataset...")
    print(f"   URL: {url}")
    
    try:
        # Download the zip file
        urllib.request.urlretrieve(url, zip_path)
        print(f"✅ Downloaded to {zip_path}")
        
        # Extract the zip file
        print("📦 Extracting dataset...")
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall('data/')
        
        print("✅ Dataset extracted to data/ directory")
        
        # List extracted files
        print("\n📂 Extracted files:")
        for file in os.listdir('data/'):
            if file.endswith('.csv') or file.endswith('.txt'):
                print(f"   - {file}")
        
        # Clean up zip file
        os.remove(zip_path)
        print(f"\n🧹 Cleaned up {zip_path}")
        
        print("\n✨ Dataset ready for use!")
        print("   - Math dataset: data/student-mat.csv")
        print("   - Portuguese dataset: data/student-por.csv")
        
        return True
        
    except Exception as e:
        print(f"❌ Error downloading dataset: {e}")
        print("\n⚠️ Fallback: The ML service will generate synthetic data for demonstration")
        return False

if __name__ == "__main__":
    download_uci_dataset()
