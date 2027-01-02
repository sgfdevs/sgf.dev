export function hasPrivateQuery(url: URL) {
	for (const key of url.searchParams.keys()) {
		const name = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
		if (
			/(token|signature|credentials?|password|secret|accesskey|apikey)$/.test(name) ||
			/^(auth|authorization|authcode|code|key|sig|passwd|pwd)$/.test(name) ||
			/^(session|sessionid|sid|nonce|csrf)$/.test(name) ||
			/^(member|memberid|user|userid|username|email|phone)$/.test(name) ||
			/^(name|firstname|lastname|fullname)$/.test(name)
		) {
			return true;
		}
	}
	return false;
}
