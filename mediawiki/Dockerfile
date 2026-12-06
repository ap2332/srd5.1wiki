FROM mediawiki:1.43.13
COPY srd.xml /opt/srd/srd.xml
COPY start-wiki.sh /opt/srd/start-wiki.sh
COPY dice-d20.svg /var/www/html/dice-d20.svg
ENTRYPOINT ["sh", "/opt/srd/start-wiki.sh"]
