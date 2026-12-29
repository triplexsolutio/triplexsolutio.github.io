import copy, contextlib, io
from datetime import date
import unittest
import json
from monthly import CURRENT, ROOT, render, merge, sync_audience
from stage import aggregate

class MonthlyTests(unittest.TestCase):
    def setUp(self):
        self.base=json.loads(CURRENT.read_text(encoding="utf8"))
        # Production data moves every week. Keep the calendar fixtures fixed.
        self.base['followers']['end']='2026-12-14'
        self.base['instagram'].update(start='2026-11-14',end='2026-12-13')
        self.base['vercel']['end']='2026-12-13'
        for key in ('google','ads'):
            self.base[key]['end']='2026-11-30'
        self.base['ads'].pop('adRevenueUsdCents',None)
        self.sample=copy.deepcopy(self.base)
        self.now=date(2027,1,1)
        self.sample['instagram'].update(start="2026-12-01",end="2026-12-31")
        self.sample['google'].update(end="2026-12-28")
        self.sample['ads'].update(end="2026-12-31")

    def test_portfolio_and_kit(self):
        state=copy.deepcopy(self.base)
        state['followers']['av']=24678
        home=render((ROOT/'index.html').read_text(encoding='utf8'),state,self.now)
        collab=sync_audience((ROOT/'colaboraciones.html').read_text(encoding='utf8'),home)
        kit=render((ROOT/'ops/media-kit.html').read_text(encoding='utf8'),state,self.now)
        for document in (home,collab,kit):
            self.assertIn('<!--m:av-->24.678',document)
            self.assertIn('class="satellite fb" href="https://www.facebook.com/triplexsolutio"',document)
            self.assertNotIn('class="satellite pin"',document)
            profiles=document.split('class="profiles"',1)[1].split('</div>',1)[0]
            self.assertEqual(profiles.count('<a '),6)
            self.assertLess(profiles.index('<!--m:fb-->'),profiles.index('<!--m:pin-->'))
            self.assertIn('<!--m:pin-->',profiles.rsplit('<a ',1)[1])
        self.assertIn('más de 24 mil',home)
        self.assertNotIn('guia-gratuita-ia',kit)

    def test_calendar_boundary(self):
        old=merge(self.base,self.sample,date(2026,12,28))
        self.assertEqual(old,self.base)
        result=merge(old,self.sample,self.now)
        self.assertEqual(result['ads']['end'],'2026-12-31')
        self.assertEqual(result['vercel'],old['vercel'])
        html=render((ROOT/'index.html').read_text(encoding='utf8'),result,self.now)
        self.assertIn('1–28 dic 2026',html)
        self.assertIn('datetime="2026-11-14">14 nov</time> – <time datetime="2026-12-13">13 dic 2026',html)
        self.assertIn('Diciembre de 2026',html)
        self.assertIn('Enero de 2027',html)
        self.assertEqual(render(html,result,self.now),html)

    def test_weekly_is_independent(self):
        traffic=copy.deepcopy(self.base['vercel'])
        traffic.update(end='2027-01-03',refs={'google.com':1})
        weekly=merge(self.base,{'vercel':traffic},date(2027,1,4))
        self.assertEqual(weekly,{**self.base,'vercel':traffic})
        html=render((ROOT/'index.html').read_text(encoding='utf8'),weekly,date(2027,1,4))
        self.assertIn('5 dic 2026</time> – <time datetime="2027-01-03">3 ene 2027',html)
        self.assertIn('Noviembre de 2026',html)
        self.assertIn('google.com</span><b>1</b>',html)
        self.assertNotIn('data-values=',html)
        self.assertEqual(merge(weekly,self.sample,date(2027,1,4))['vercel'],traffic)

    def test_traffic_rejects_mixed_periods_and_untrusted_fields(self):
        row=self.base['vercel']
        for changes in ({'daily':row['daily'][:-1]}, {'pageviews':row['pageviews']+1},
                        {'refs':{'<script>':1}}, {'end':'2027-01-01'}, {'end':'2026-12-01'}):
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(merge(self.base,{'vercel':{**row,**changes}},self.now),self.base)

    def test_monthly_web_revenue(self):
        source=(ROOT/'index.html').read_text(encoding='utf8')
        ads=self.sample['ads']
        state=merge(self.base,{'ads':dict(ads,adRevenueUsdCents=123405)},self.now)
        html=render(source,state,self.now)
        self.assertIn('+1.234,05 $',html)
        self.assertEqual(html,render(html,state,self.now))
        self.assertEqual(merge(state,{'ads':ads},self.now),state)
        correction=merge(state,{'ads':dict(ads,adRevenueUsdCents=0)},self.now)
        self.assertIn('+0,00 $',render(html,correction,self.now))
        following=merge(state,{'ads':dict(ads,end='2027-01-31')},date(2027,2,1))
        self.assertNotIn('class="ad-revenue"',render(html,following,date(2027,2,1)))
        self.assertNotIn('+1.234,05 $',render(html,following,date(2027,2,1)))

    def test_reject_invalid_or_partial_revenue(self):
        for value in (True, -1, 0.1, '120', None, 10**11+1):
            row=dict(self.sample['ads'],adRevenueUsdCents=value)
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(merge(self.base,{'ads':row},self.now),self.base)
        partial=dict(self.sample['ads'],end='2026-12-30',adRevenueUsdCents=125)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(merge(self.base,{'ads':partial},self.now),self.base)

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
