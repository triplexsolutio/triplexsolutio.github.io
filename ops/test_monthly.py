import copy, contextlib, io
from datetime import date
import unittest
import json
from monthly import CURRENT, ROOT, render, merge
from stage import aggregate

class MonthlyTests(unittest.TestCase):
    def setUp(self):
        self.base=json.loads(CURRENT.read_text(encoding="utf8"))
        self.sample=copy.deepcopy(self.base)
        self.now=date(2027,1,1)
        self.sample['instagram'].update(start="2026-12-01",end="2026-12-31")
        self.sample['google'].update(end="2026-12-28")
        self.sample['ads'].update(end="2026-12-31")

    def test_calendar_boundary(self):
        old=merge(self.base,self.sample,date(2026,12,28))
        self.assertEqual(old,self.base)
        result=merge(old,self.sample,self.now)
        self.assertEqual(result['ads']['end'],'2026-12-31')
        self.assertEqual(result['vercel'],old['vercel'])
        html=render((ROOT/'index.html').read_text(encoding='utf8'),result,self.now)
        self.assertIn('1–28 dic 2026',html)
        self.assertIn('Noviembre de 2026',html)
        self.assertIn('Diciembre de 2026',html)
        self.assertIn('Enero de 2027',html)
        self.assertEqual(render(html,result,self.now),html)

    def test_private_or_invalid_values_never_reach_output(self):
        self.sample['ads']['revenue']=1
        self.sample['google']['searchClicks']=-1
        with contextlib.redirect_stdout(io.StringIO()):
            result=merge(self.base,self.sample,self.now)
        self.assertEqual(result['ads'],self.base['ads'])
        self.assertEqual(result['google'],self.base['google'])
        self.assertEqual(result['instagram'],self.sample['instagram'])

    def test_windsor_overlap_and_gaps(self):
        def sample(i):
            return dict(date=f'2026-12-{i:02d}',views=100,total_interactions=6,likes=5,saves=1,shares=0,comments=0)
        rows=[sample(i) for i in range(1,32)]
        complete=aggregate(rows[:18]+rows[3:],date(2026,12,1),date(2026,12,31))
        self.assertEqual(complete['interactions'],186)
        self.assertEqual(complete['engagementBps'],600)
        self.assertEqual(aggregate(rows[:4]+rows[5:],date(2026,12,1),date(2026,12,31))['end'],'2026-12-04')

if __name__=='__main__': unittest.main()
