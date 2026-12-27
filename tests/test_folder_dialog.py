import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import folder_dialog


def finished(code=0,out='""'):
    return subprocess.CompletedProcess([],code,out,'')


class FolderDialogTests(unittest.TestCase):
    def test_returns_chosen_folder_with_umlauts(self):
        with patch.object(folder_dialog.subprocess,'run',return_value=finished(out='"D:/B\\u00fcro/Sicherung"\n')) as run:
            self.assertEqual(folder_dialog.choose_folder('D:/Alt'),'D:/Büro/Sicherung')
        self.assertEqual(run.call_args.args[0][-1],'D:/Alt')

    def test_cancel_returns_empty_string(self):
        with patch.object(folder_dialog.subprocess,'run',return_value=finished()):
            self.assertEqual(folder_dialog.choose_folder(),'')

    def test_failure_is_reported_and_dialog_can_be_opened_again(self):
        with patch.object(folder_dialog.subprocess,'run',return_value=finished(1,'')):
            with self.assertRaises(RuntimeError):folder_dialog.choose_folder()
        with patch.object(folder_dialog.subprocess,'run',return_value=finished()):
            self.assertEqual(folder_dialog.choose_folder(),'')

    def test_only_one_dialog_at_a_time(self):
        with folder_dialog.LOCK:
            with self.assertRaises(ValueError):folder_dialog.choose_folder()

    def test_invalid_start_folder(self):
        for value in (None,5,'x'*1001,'a\0b'):
            with self.assertRaises(ValueError):folder_dialog.choose_folder(value)

    def test_dialog_script_compiles(self):
        compile(folder_dialog.DIALOG,'dialog','exec')


if __name__=='__main__':
    unittest.main()
