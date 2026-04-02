import requests

urls = [
    'https://volcanoes.usgs.gov/rss_vhp.xml',
    'https://volcanoes.usgs.gov/vhp/rss_vhp.xml',
    'https://volcanoes.usgs.gov/vhp/feeds/vhp.xml',
    'https://volcanoes.usgs.gov/vhp/rss.xml',
    'https://volcanoes.usgs.gov/vhp/active_eruption.xml',
]

for u in urls:
    try:
        r = requests.head(u, timeout=10)
        print(u, r.status_code)
    except Exception as e:
        print(u, 'err', e)
