import json
import re
import time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        console_errors = []
        console_warnings = []
        page_errors = []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else (console_warnings.append(m.text) if m.type == "warning" else None))
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector("h1")
        page.evaluate("document.documentElement.style.scrollBehavior = 'auto'")

        # 1. Sample story & conflict wording check
        header_text = page.locator("header").inner_text()
        assert "Repayment form dated 30 Jun 2019 (S1190) — before registration" in header_text
        assert "Repaid 30 Jun 2019" not in header_text

        # 2. Shareholder alignment (< 3px drift between number and FY label)
        drift = page.evaluate("""() => {
            const cols = [...document.querySelectorAll('header div.flex.flex-col.items-center')];
            return cols.map(c => {
                const [num, fy] = c.querySelectorAll('span');
                const nr = num.getBoundingClientRect();
                const fr = fy.getBoundingClientRect();
                return Math.abs((nr.left + nr.width / 2) - (fr.left + fr.width / 2));
            });
        }""")
        print("Shareholder alignment drift (px):", drift)
        assert len(drift) == 3 and all(d < 3.0 for d in drift), drift

        # 3. Mobile 360px & 320px overflow + Load JSON nav shortcut
        for w in [360, 320]:
            page.set_viewport_size({"width": w, "height": 800})
            page.wait_for_timeout(150)
            ov = page.evaluate("({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })")
            assert ov["sw"] <= ov["cw"] + 1, ov
        page.set_viewport_size({"width": 360, "height": 800})
        page.locator("nav a[href='#load-data']").click()
        page.wait_for_timeout(150)
        load_top = page.locator("#load-data").bounding_box()["y"]
        assert 40 <= load_top <= 750, load_top

        # 4. Keyboard focus ring on file input label (Tab onto file input)
        page.set_viewport_size({"width": 1280, "height": 800})
        page.locator("#raw-heading").focus()
        for _ in range(5):
            page.keyboard.press("Tab")
            if page.evaluate("document.activeElement?.getAttribute('type') === 'file'"):
                break
        page.wait_for_timeout(200)
        label_styles = page.evaluate("""() => {
            const el = document.querySelector('#load-data label');
            const cs = getComputedStyle(el);
            return { activeType: document.activeElement?.getAttribute('type'), boxShadow: cs.boxShadow, borderColor: cs.borderColor };
        }""")
        print("Focused file label styles:", label_styles)
        assert label_styles["activeType"] == "file" and label_styles["borderColor"] == "rgb(15, 107, 102)"

        # 5. Interactive tabs, YearExplorer, actionable issues, and Print completeness
        page.get_by_role("tab", name="Financials").click()
        page.wait_for_selector("svg.recharts-surface")
        page.wait_for_timeout(150)
        page.locator("section[aria-labelledby='charts-heading'] tbody tr", has_text="2023-24").click()
        page.wait_for_timeout(150)
        explorer_text = page.locator("#year-explorer").inner_text()
        assert "FY 2023-24" in explorer_text and "as filed" in explorer_text.lower() and "corrected" in explorer_text.lower()

        page.get_by_role("tab", name="Timeline").click()
        page.get_by_role("button", name="Accounts only (8)").click()
        page.get_by_role("tab", name=re.compile(r"^Data checks")).click()
        page.get_by_role("button", name="Inspect FY 2023-24 →").first.click()
        page.wait_for_timeout(150)
        assert page.locator("#year-explorer").is_visible()

        page.get_by_role("tab", name=re.compile(r"^Data checks")).click()
        page.get_by_role("button", name="Check (1)").click()
        page.wait_for_timeout(150)
        page.emulate_media(media="print")
        page.wait_for_timeout(250)
        print_metrics = page.evaluate("""() => ({
            timelineYears: [...document.querySelectorAll('section[aria-labelledby="timeline-heading"] > ol > li')].filter(el => getComputedStyle(el).display !== 'none').length,
            issuesCards: [...document.querySelectorAll('#issues ol > li')].filter(el => getComputedStyle(el).display !== 'none').length,
            chartSvgs: [...document.querySelectorAll('svg.recharts-surface')].filter(el => getComputedStyle(el).display !== 'none').length,
            hasClientBriefDate: /Client Brief · /i.test(document.querySelector('header')?.innerText ?? ''),
            hasMcaNote: (document.querySelector('header')?.innerText ?? '').includes('MCA filings'),
            hasFullGapLabel: (document.body.innerText ?? '').includes('FY 2020-21: no accounts filed'),
        })""")
        print("Print completeness metrics:", print_metrics)
        assert print_metrics["timelineYears"] == 9
        assert print_metrics["issuesCards"] == 9
        assert print_metrics["chartSvgs"] >= 2
        assert print_metrics["hasClientBriefDate"] and print_metrics["hasMcaNote"]
        assert print_metrics["hasFullGapLabel"]
        page.emulate_media(media="screen")

        # 6. Realistic 5,000-record stress (loans + events + invalid)
        records = []
        for i in range(1000):
            records.append({"id": f"LR{i}", "form": "CHG-1", "filed": f"202{(i%4)+1}-02-01", "lender": f"Bank {i}", "amount_inr": 5000000})
            records.append({"id": f"LP{i}", "form": "CHG-4", "filed": f"202{(i%4)+1}-09-01", "lender": f"Other {i}", "amount_inr": 5000000})
            records.append({"id": f"EV{i}", "form": "Director joined", "filed": f"202{(i%4)+1}-05-10", "name": f"Person {i}"})
            records.append({"id": f"UN{i}", "form": "Accounts", "filed": "2024-10-01", "financial_year": "2023-24", "unit": f"weird-unit-{i}", "revenue": 100, "profit": 10})
            records.append({"id": f"BD{i}", "form": "Accounts", "filed": "bad-date", "financial_year": "2023-24", "unit": "lakhs", "revenue": 10, "profit": 1})
        stress_json = json.dumps({"company": "Realistic 5k Co", "filings": records})
        assert len(stress_json.encode("utf-8")) < 1_000_000

        page.locator("#paste-filings").fill(stress_json)
        t0 = time.perf_counter()
        page.get_by_role("button", name="Analyze filings").click()
        page.wait_for_function("document.querySelector('h1')?.textContent === 'Realistic 5k Co'")
        t1 = time.perf_counter()
        render_ms = round((t1 - t0) * 1000, 1)

        stress_metrics = page.evaluate("""() => ({
            domNodes: document.querySelectorAll('*').length,
            liInDetails: document.querySelectorAll('section[aria-labelledby="raw-heading"] details li').length,
            maxIssueMsgLen: Math.max(0, ...[...document.querySelectorAll('#issues li p, #issues div p')].filter(p => getComputedStyle(p).display !== 'none').map(p => (p.textContent ?? '').length)),
            pageHeight: document.documentElement.scrollHeight,
        })""")
        print(f"Realistic 5k stress: render_ms={render_ms}ms, metrics={stress_metrics}")
        assert stress_metrics["domNodes"] < 5000
        assert stress_metrics["liInDetails"] == 0
        assert stress_metrics["maxIssueMsgLen"] < 600
        assert stress_metrics["pageHeight"] < 60000

        # Restore back to sample
        t_r0 = time.perf_counter()
        page.get_by_role("button", name="Clean sample").click()
        page.wait_for_function("document.querySelector('h1')?.textContent === 'Tarangini Packaging Private Limited'")
        restore_ms = round((time.perf_counter() - t_r0) * 1000, 1)
        print(f"Restore to sample: {restore_ms}ms")

        assert len(console_errors) == 0 and len(page_errors) == 0
        assert not any("width(0) and height(0)" in w for w in console_warnings), f"Unexpected Recharts size warnings: {console_warnings}"
        browser.close()
        print("ALL BROWSER QA GATES PASSED!")


if __name__ == "__main__":
    run()
