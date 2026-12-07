"""Run with python tests/deadline_ui.py after installing Playwright and Chromium."""

import os
import json
from datetime import datetime, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

APP = Path(__file__).resolve().parents[1] / "src/main/assets/index.html"


def badge(page, task_id):
    return page.locator(f"#task-{task_id} .tabLabel")


def task(task_id, due, *, done=False, subs=None):
    return dict(id=task_id, title=task_id, date=due, done=done, subs=subs or [],
                list="inbox", note="", star=False)


def open_app(browser, zone, local_time, tasks):
    page = browser.new_page(timezone_id=zone, reduced_motion="reduce",
                            viewport={"width": 320, "height": 700},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(4500)
    target = datetime.fromisoformat(local_time)
    page.clock.install(time=target - timedelta(minutes=1))
    page.clock.pause_at(target)
    page.add_init_script(f"""
        if (!localStorage.getItem('leaf.tasks.v1')) {{
            localStorage.setItem('leaf.tasks.v1', JSON.stringify({{
                lists: [{{id: 'inbox', name: '我的任务'}}],
                tasks: {json.dumps(tasks)}, view: 'inbox', sort: 'created'
            }}));
        }}
    """)
    page.goto(APP.as_uri())
    return page


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv("CHROMIUM_PATH") or None)
        page = open_app(browser, "Asia/Shanghai", "2027-01-31T23:58:55+08:00", [
            task("today", "2027-01-31"),
            task("later", "2027-02-02", subs=[{"title": "A", "done": False}]),
            task("past", "2027-01-30"),
            task("no-date", ""),
            task("finished", "2027-01-31", done=True),
        ])
        expect(badge(page, "today")).to_have_text("今天截止 · 还剩1分钟")
        expect(badge(page, "later")).to_have_text("2月2日截止 · 还剩2天")
        expect(badge(page, "past")).to_have_text("1月30日截止 · 已逾期")
        expect(badge(page, "no-date")).to_have_text("待处理")
        page.locator("#doneCount").press("Enter")
        expect(badge(page, "finished")).to_have_text("已完成")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

        page.locator("#task-today .body").press("Enter")
        name = page.get_by_label("任务名称")
        name.fill("编辑中的任务")
        page.clock.run_for(12_000)
        expect(badge(page, "today")).to_have_text("今天截止 · 不到1分钟")
        expect(name).to_be_focused()
        page.clock.run_for(60_000)
        expect(badge(page, "today")).to_have_text("1月31日截止 · 已逾期")
        expect(name).to_have_value("编辑中的任务")
        page.get_by_label("截止日期").fill("2027-02-01")
        page.get_by_role("button", name="保存", exact=True).press("Enter")
        expect(badge(page, "today")).to_have_text("今天截止 · 还剩23小时59分钟")
        page.get_by_role("button", name="完成任务 编辑中的任务", exact=True).press("Enter")
        expect(badge(page, "today")).to_have_text("已完成")
        page.get_by_role("button", name="恢复任务 编辑中的任务", exact=True).press("Enter")
        expect(badge(page, "today")).to_have_text("今天截止 · 还剩23小时59分钟")
        page.reload()
        expect(badge(page, "today")).to_have_text("今天截止 · 还剩23小时59分钟")

        dst = open_app(browser, "America/New_York", "2027-03-14T00:00:00-05:00", [
            task("spring-forward", "2027-03-14")
        ])
        expect(badge(dst, "spring-forward")).to_have_text("今天截止 · 还剩23小时")
        browser.close()


if __name__ == "__main__":
    main()
