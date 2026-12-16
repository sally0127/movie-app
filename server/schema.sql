USE cinebook;

CREATE TABLE showtimes(
  id INT PRIMARY KEY AUTO_INCREMENT,
  cinema VARCHAR(50) NOT NULL,
  movie_id INT NOT NULL,
  movie_title VARCHAR(255) NOT NULL,
  start_time DATETIME NOT NULL,
  UNIQUE (cinema, movie_id, start_time)
);

CREATE TABLE seats(
  id INT PRIMARY KEY AUTO_INCREMENT,
  showtime_id INT NOT NULL,
  seat_code VARCHAR(5) NOT NULL,
  status ENUM('available', 'selected', 'sold') NOT NULL DEFAULT 'available',
  held_by VARCHAR(128),
  hold_expires_at	DATETIME,
  UNIQUE (showtime_id, seat_code),
  FOREIGN KEY (showtime_id) REFERENCES showtimes(id) 
);

CREATE TABLE orders(
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id VARCHAR(128) NOT NULL,
  showtime_id INT NOT NULL,
  payment_method ENUM('online', 'counter') NOT NULL,
  status ENUM('paid', 'refunded') NOT NULL DEFAULT 'paid',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (showtime_id) REFERENCES showtimes(id)
);

CREATE TABLE order_seats(
  order_id INT NOT NULL,
  seat_id INT NOT NULL,
  PRIMARY KEY (order_id, seat_id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (seat_id) REFERENCES seats(id)
);