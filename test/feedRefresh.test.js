const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '../src/startpage.js'), 'utf8');

describe('feed refresh timestamp', () => {
	let page;
	let settings;
	let $;

	beforeEach(() => {
		jest.useFakeTimers();
		settings = {
			data: { FeedReddit: true, FeedRedditUrl: 'https://example.com/feed' },
			meta: { lastUpdate: 123 },
			updateTimestamp: jest.fn(timestamp => { settings.meta.lastUpdate = timestamp; })
		};
		$ = jest.fn(() => ({ css: jest.fn(), html: jest.fn() }));
		$.ajax = jest.fn();
		$.each = jest.fn();
		page = { $, settings, navigator: { onLine: true }, document: { addEventListener() {} }, Date, setTimeout };
		vm.runInNewContext(source, page);
	});

	afterEach(() => jest.useRealTimers());

	function finishRequest(index = 0) {
		$.ajax.mock.calls[index][0].success({ data: { children: [] } });
	}

	test('reconnecting after an offline refresh does not mark unseen items as read', () => {
		page.navigator.onLine = false;
		page.loadFeeds();
		page.navigator.onLine = true;
		jest.advanceTimersByTime(10000);
		expect(settings.updateTimestamp).not.toHaveBeenCalled();
	});

	test('an online hint alone cannot confirm a successful refresh', () => {
		page.loadFeeds();
		jest.advanceTimersByTime(10000);
		expect(settings.updateTimestamp).not.toHaveBeenCalled();
	});

	test.each([
		[503, '<rss/>'],
		[200, '<broken'],
		[200, '<rss/>']
	])('validates an RSS response before recording it (%i, %s)', async (status, body) => {
		settings.data = { FeedFedora: true };
		page.DOMParser = DOMParser;
		page.console = { log: jest.fn() };
		page.fetch = jest.fn().mockResolvedValue({ ok: status === 200, status, text: () => body });
		$.mockImplementation(() => ({ css: jest.fn(), html: jest.fn(), each: jest.fn() }));
		page.loadFeeds();
		await jest.advanceTimersByTimeAsync(10000);
		const success = status === 200 && body === '<rss/>';
		expect(settings.updateTimestamp).toHaveBeenCalledTimes(success ? 1 : 0);
	});

	test('going offline before the delayed write keeps the previous timestamp', () => {
		page.loadFeeds();
		finishRequest();
		page.navigator.onLine = false;
		jest.advanceTimersByTime(10000);
		expect(settings.updateTimestamp).not.toHaveBeenCalled();
	});

	test('a successful refresh still records the start time after ten seconds', () => {
		const start = Date.now();
		page.loadFeeds();
		jest.advanceTimersByTime(4000);
		finishRequest();
		jest.advanceTimersByTime(5999);
		expect(settings.updateTimestamp).not.toHaveBeenCalled();
		jest.advanceTimersByTime(1);
		expect(settings.updateTimestamp).toHaveBeenCalledTimes(1);
		expect(settings.updateTimestamp).toHaveBeenCalledWith(start);
	});

	test('a late response cannot overwrite a newer successful refresh', () => {
		page.loadFeeds();
		jest.advanceTimersByTime(60000);
		const later = Date.now();
		page.loadFeeds();
		finishRequest(1);
		jest.advanceTimersByTime(10000);
		finishRequest(0);
		jest.runOnlyPendingTimers();
		expect(settings.updateTimestamp).toHaveBeenCalledTimes(1);
		expect(settings.updateTimestamp).toHaveBeenCalledWith(later);
	});
});
