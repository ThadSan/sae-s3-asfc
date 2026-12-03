FROM php:8.3-apache
RUN apt-get update && apt-get install -y libpq-dev && docker-php-ext-install pdo_pgsql
RUN printf '<Directory /var/www/html/api>\n    FallbackResource /api/index.php\n</Directory>\n' > /etc/apache2/conf-enabled/api.conf
