import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from session_store import MAX_IDLE, SessionStore

ID='a'*24
WRAPPED={'iv':'b'*16,'ciphertext':'c'*64}


class SessionStoreTests(unittest.TestCase):
    def setUp(self):
        self.now=0.0
        self.store=SessionStore(lambda:self.now)

    def test_only_the_same_session_gets_its_key_back(self):
        self.store.put({'id':ID,'wrapped':WRAPPED})
        self.assertEqual(self.store.get({'id':ID}),{'wrapped':WRAPPED})
        self.assertEqual(self.store.get({'id':'x'*24}),{'wrapped':None})

    def test_locking_and_idle_time_end_the_session(self):
        self.store.put({'id':ID,'wrapped':WRAPPED})
        self.now=MAX_IDLE-1;self.assertIsNotNone(self.store.get({'id':ID})['wrapped'])
        self.now+=MAX_IDLE;self.assertIsNone(self.store.get({'id':ID})['wrapped'])
        self.store.put({'id':ID,'wrapped':WRAPPED})
        self.assertEqual(self.store.delete({'id':ID}),{'deleted':True});self.assertIsNone(self.store.get({'id':ID})['wrapped'])

    def test_rejects_unexpected_content(self):
        for body in ({},{'id':ID},{'id':'kurz','wrapped':WRAPPED},{'id':ID,'wrapped':{**WRAPPED,'passwort':'x'*20}},{'id':ID,'wrapped':{'iv':'b'*16,'ciphertext':'d'*5000}}):
            with self.assertRaises(ValueError):self.store.put(body)


if __name__=='__main__':
    unittest.main()
