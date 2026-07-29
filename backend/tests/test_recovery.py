import unittest
import os
import tempfile
import hashlib
from recovery_engine.carver import FileCarver, filetime_to_str, SIGNATURES
from app.api.endpoints.recovery import get_file_category, calculate_file_hash

class TestForensicRecoveryEngine(unittest.TestCase):
    def setUp(self):
        self.carver = FileCarver()

    def test_filetime_conversion(self):
        # 131238472910000000 FILETIME is approx October 17, 2016
        time_str = filetime_to_str(131238472910000000)
        self.assertIn("2016", time_str)

    def test_file_categorization(self):
        self.assertEqual(get_file_category("png"), "Images")
        self.assertEqual(get_file_category(".JPG"), "Images")
        self.assertEqual(get_file_category("docx"), "Documents")
        self.assertEqual(get_file_category("zip"), "Archives")
        self.assertEqual(get_file_category("mp4"), "Videos")
        self.assertEqual(get_file_category("dll"), "Others")

    def test_hash_calculation(self):
        # Create a temp file with unique content
        with tempfile.NamedTemporaryFile(delete=False) as tmp:
            tmp.write(b"FORENSIC_ACQUISITION_VERIFICATION_TEST")
            tmp_path = tmp.name

        try:
            # Expected SHA-256
            expected_hash = hashlib.sha256(b"FORENSIC_ACQUISITION_VERIFICATION_TEST").hexdigest().upper()
            calculated = calculate_file_hash(tmp_path, "SHA-256")
            self.assertEqual(calculated, expected_hash)
            
            # Expected MD5
            expected_md5 = hashlib.md5(b"FORENSIC_ACQUISITION_VERIFICATION_TEST").hexdigest().upper()
            calculated_md5 = calculate_file_hash(tmp_path, "MD5")
            self.assertEqual(calculated_md5, expected_md5)
        finally:
            os.remove(tmp_path)

    def test_carver_signatures(self):
        self.assertIn("png", SIGNATURES)
        self.assertIn("pdf", SIGNATURES)
        self.assertEqual(SIGNATURES["png"]["category"], "Images")
        self.assertEqual(SIGNATURES["pdf"]["category"], "Documents")

if __name__ == "__main__":
    unittest.main()
