import sys
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import ollama_client as client

GONE=urllib.error.URLError(ConnectionRefusedError())


class OllamaClientTests(unittest.TestCase):
    def test_starts_the_service_and_repeats_the_question(self):
        for lost in (GONE,ConnectionResetError()):
            with patch.object(client,'request',side_effect=[lost,{'ok':1}]) as call,patch.object(client,'ensure_running',return_value=True):
                self.assertEqual(client.ollama('/api/chat',{'model':'m'}),{'ok':1})
                self.assertEqual(call.call_count,2)

    def test_does_not_repeat_after_timeout_or_without_service(self):
        for error,started in ((urllib.error.URLError(TimeoutError()),True),(TimeoutError(),True),(GONE,False)):
            with patch.object(client,'request',side_effect=error) as call,patch.object(client,'ensure_running',return_value=started):
                with self.assertRaises(OSError):client.ollama('/api/chat',{'model':'m'})
                self.assertEqual(call.call_count,1)

    def test_start_runs_without_a_window_and_only_when_needed(self):
        with patch.object(client,'is_running',side_effect=[False,False,False,True]),patch.object(client,'find_ollama',return_value='ollama.exe'),patch.object(client.subprocess,'Popen') as start,patch.object(client.time,'sleep'):
            self.assertTrue(client.ensure_running())
            self.assertEqual(start.call_args.args[0],['ollama.exe','serve']);self.assertIn('creationflags',start.call_args.kwargs)
        with patch.object(client,'is_running',return_value=True),patch.object(client.subprocess,'Popen') as start:
            self.assertTrue(client.ensure_running());start.assert_not_called()
        with patch.object(client,'is_running',return_value=False),patch.object(client,'find_ollama',return_value=None):
            self.assertFalse(client.ensure_running())


if __name__=='__main__':
    unittest.main()
