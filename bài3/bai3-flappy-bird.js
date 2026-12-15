// Bài 3 (Nâng cao): Game Flappy Bird mượt mà với vật lý trọng lực, hệ thống Level/Interval,
// phím ArrowDown, Khiên bảo vệ (Shield), âm thanh Web Audio API, Tạm dừng và lưu kỷ lục localStorage.

$(function () {
    // Khai báo đối tượng DOM
    var $container = $("#container");
    var $bird = $("#bird");
    var $pole = $(".pole");
    var $pole_1 = $("#pole_1");
    var $pole_2 = $("#pole_2");
    var $ground = $("#ground");
    var $score = $("#score");
    var $bestScore = $("#best_score");
    var $level = $("#level");
    var $intervalInfo = $("#interval_info");
    var $levelToast = $("#level_toast");
    var $shieldBadge = $("#shield_badge");
    var $shieldItem = $("#shield_item");
    var $playBtn = $("#play_btn");
    var $pauseBtn = $("#pause_btn");
    var $resumeBtn = $("#resume_btn");
    var $soundBtn = $("#sound_btn");
    var $restartBtn = $("#restart_btn");
    var $overlay = $("#overlay");
    var $pauseOverlay = $("#pause_overlay");
    var $overlayCard = $("#overlay .overlay-card");
    var $overlayTitle = $("#overlay_title");
    var $overlayMessage = $("#overlay_message");
    var $overlayBest = $("#overlay_best");

    // Kích thước vùng chơi
    var container_width = parseInt($container.width(), 10);
    var container_height = parseInt($container.height(), 10);
    var ground_height = parseInt($ground.height(), 10);
    var playable_height = container_height - ground_height;
    var pole_initial_position = -70;
    var bird_left = parseInt($bird.css("left"), 10);
    var bird_height = parseInt($bird.height(), 10);

    // Biến trạng thái game
    var the_game = null;
    var game_over = false;
    var game_started = false;
    var is_paused = false;
    var score_updated = false;
    var sound_enabled = true;

    // Vật lý mượt cho Bird (tính theo vận tốc & trọng lực chuẩn hóa theo dt)
    var bird_y = playable_height * 0.42;
    var bird_velocity = 0;
    var gravity = 0.65;        // Trọng lực rơi êm ái
    var flap_impulse = -8.6;   // Lực vỗ cánh mượt
    var max_fall_speed = 9.5;  // Giới hạn tốc độ rơi tối đa để dễ kiểm soát

    // Tốc độ ống khói & trạng thái Level
    var base_speed = 6.5;      // Di chuyển ống khói mượt hơn
    var pole_right = pole_initial_position;
    var ground_offset = 0;
    var last_top_height = 120;
    var current_score = 0;
    var current_level = 1;
    var current_interval = 40;

    // Khiên bảo vệ (Shield Power-up)
    var has_shield = false;
    var is_invincible = false;
    var shield_active_on_screen = false;
    var shield_right = -40;
    var shield_top = 150;

    // Lưu & đọc điểm cao nhất (localStorage)
    var BEST_KEY = "flappy_bird_bai3_best_score";
    var best_score = parseInt(localStorage.getItem(BEST_KEY), 10) || 0;
    $bestScore.text(best_score);

    // ----------------- ÂM THANH WEB AUDIO API (không cần file MP3) -----------------
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    var audioCtx = null;

    function playTone(freq, duration, type, volume) {
        if (!sound_enabled || !AudioCtx) return;
        try {
            if (!audioCtx) audioCtx = new AudioCtx();
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.type = type || "sine";
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(volume || 0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (err) {
            // Bỏ qua nếu trình duyệt chặn autoplay trước khi người dùng tương tác
        }
    }

    function sfxFlap() { playTone(440, 0.09, "triangle", 0.07); }
    function sfxScore() {
        playTone(660, 0.08, "sine", 0.09);
        setTimeout(function () { playTone(880, 0.12, "sine", 0.09); }, 65);
    }
    function sfxLevelUp() {
        playTone(523, 0.09, "square", 0.06);
        setTimeout(function () { playTone(659, 0.09, "square", 0.06); }, 85);
        setTimeout(function () { playTone(784, 0.18, "square", 0.07); }, 170);
    }
    function sfxShield() { playTone(980, 0.16, "sine", 0.09); }
    function sfxHit() { playTone(160, 0.22, "sawtooth", 0.1); }
    function sfxVictory() {
        [523, 659, 784, 1046].forEach(function (f, idx) {
            setTimeout(function () { playTone(f, 0.2, "triangle", 0.09); }, idx * 120);
        });
    }

    // ----------------- CẤU HÌNH LEVEL & INTERVAL -----------------
    function getLevelConfig(scoreValue) {
        if (scoreValue >= 40) return { level: 4, interval: 20, gap: 156, theme: "theme-lv4" };
        if (scoreValue >= 20) return { level: 3, interval: 25, gap: 162, theme: "theme-lv3" };
        if (scoreValue >= 5) return { level: 2, interval: 30, gap: 168, theme: "theme-lv2" };
        return { level: 1, interval: 40, gap: 174, theme: "theme-lv1" };
    }

    function showLevelToast(text) {
        $levelToast.text(text).removeClass("hidden").stop(true, true).fadeIn(150).delay(900).fadeOut(350);
    }

    function updateLevelIfNeeded(scoreValue) {
        var cfg = getLevelConfig(scoreValue);
        if (cfg.level !== current_level) {
            current_level = cfg.level;
            current_interval = cfg.interval;
            $level.text(current_level);
            $intervalInfo.text("(" + current_interval + "ms)");
            $container.removeClass("theme-lv1 theme-lv2 theme-lv3 theme-lv4").addClass(cfg.theme);

            sfxLevelUp();
            showLevelToast("LEVEL " + current_level + "!");

            // Cập nhật vòng lặp với Interval mới
            clearInterval(the_game);
            the_game = setInterval(gameLoop, current_interval);
        }
    }

    // Tạo chiều cao ống khói mượt (hạn chế chênh lệch quá gắt giữa 2 cột liên tiếp)
    function randomizePoles() {
        var cfg = getLevelConfig(current_score);
        var gap = cfg.gap;
        var minHeight = 50;
        var maxTopHeight = playable_height - gap - minHeight;

        var minNext = Math.max(minHeight, last_top_height - 105);
        var maxNext = Math.min(maxTopHeight, last_top_height + 105);
        var topHeight = Math.floor(Math.random() * (maxNext - minNext + 1)) + minNext;
        var bottomHeight = playable_height - gap - topHeight;

        last_top_height = topHeight;
        $pole_1.css("height", topHeight + "px");
        $pole_2.css("height", bottomHeight + "px");

        // 30% cơ hội xuất hiện Khiên bảo vệ trong khe ống khói nếu người chơi chưa có khiên
        if (!has_shield && !shield_active_on_screen && Math.random() < 0.3) {
            shield_active_on_screen = true;
            shield_right = pole_initial_position + 16;
            shield_top = topHeight + Math.floor(gap / 2) - 17;
            $shieldItem.css({ right: shield_right + "px", top: shield_top + "px" }).removeClass("hidden");
        }
    }

    function updateShieldUI() {
        if (has_shield) {
            $bird.addClass("has-shield");
            $shieldBadge.removeClass("hidden");
        } else {
            $bird.removeClass("has-shield");
            $shieldBadge.addClass("hidden");
        }
    }

    // ----------------- VÒNG LẶP GAME CHÍNH -----------------
    function gameLoop() {
        if (is_paused || game_over) return;

        // Chuẩn hóa thời gian bước nhảy vật lý theo Interval (40ms là chuẩn 1.0)
        // Giúp ống khói nhanh hơn khi lên Level nhưng chim vẫn rơi mượt, không bị rơi đột ngột
        var dt = current_interval / 40;

        // Cập nhật vị trí & góc nghiêng của chim
        bird_velocity = Math.min(bird_velocity + gravity * dt, max_fall_speed);
        bird_y += bird_velocity * dt * 1.45;

        // Chạm trần mềm (không thua oan)
        if (bird_y < 4) {
            bird_y = 4;
            bird_velocity = 0.5;
        }

        var angle = Math.max(-28, Math.min(55, bird_velocity * 5.2));
        $bird.css({
            top: bird_y + "px",
            transform: "rotate(" + angle + "deg)"
        });

        // Di chuyển ống khói & mặt đất
        pole_right += base_speed;
        $pole.css("right", pole_right + "px");

        ground_offset = (ground_offset - base_speed) % 40;
        $ground.css("background-position", ground_offset + "px 0");

        // Di chuyển vật phẩm Khiên bảo vệ nếu đang hiển thị
        if (shield_active_on_screen) {
            shield_right += base_speed;
            $shieldItem.css("right", shield_right + "px");

            if (collision($bird, $shieldItem, 2)) {
                has_shield = true;
                shield_active_on_screen = false;
                $shieldItem.addClass("hidden");
                updateShieldUI();
                sfxShield();
                showLevelToast("🛡️ ĐÃ NHẬN KHIÊN!");
            } else if (shield_right > container_width + 40) {
                shield_active_on_screen = false;
                $shieldItem.addClass("hidden");
            }
        }

        // Kiểm tra va chạm (mặt đất hoặc ống khói)
        var hitGround = bird_y + bird_height >= playable_height;
        var hitPole = collision($bird, $pole_1, 7) || collision($bird, $pole_2, 7);

        if (hitGround || hitPole) {
            if (is_invincible) {
                // Đang trong thời gian bất tử sau khi vỡ khiên
                if (hitGround) {
                    bird_y = playable_height - bird_height - 10;
                    bird_velocity = flap_impulse * 0.7;
                }
            } else if (has_shield) {
                // Khiên đỡ 1 lần va chạm!
                has_shield = false;
                is_invincible = true;
                updateShieldUI();
                sfxHit();
                showLevelToast("🛡️ KHIÊN ĐÃ CỨU BẠN!");
                $bird.addClass("invincible");
                bird_velocity = flap_impulse * 0.75;
                if (hitGround) {
                    bird_y = playable_height - bird_height - 30;
                }
                setTimeout(function () {
                    is_invincible = false;
                    $bird.removeClass("invincible");
                }, 1200);
            } else {
                sfxHit();
                stopGame(false);
                return;
            }
        }

        // Tính điểm khi chim vượt qua ống khói
        if (pole_right > container_width - bird_left && !score_updated) {
            current_score += 1;
            $score.text(current_score);
            score_updated = true;

            if (current_score > best_score) {
                best_score = current_score;
                $bestScore.text(best_score);
                localStorage.setItem(BEST_KEY, String(best_score));
            }

            // Đạt 50 điểm -> Chiến thắng!
            if (current_score >= 50) {
                sfxVictory();
                stopGame(true);
                return;
            }

            sfxScore();
            updateLevelIfNeeded(current_score);
        }

        // Reset ống khói mới khi ống cũ ra khỏi màn hình
        if (pole_right > container_width) {
            randomizePoles();
            score_updated = false;
            pole_right = pole_initial_position;
            $pole.css("right", pole_right + "px");
        }
    }

    // Vỗ cánh bay lên mượt mà
    function flap() {
        if (!game_started || game_over || is_paused) return;
        bird_velocity = flap_impulse;
        sfxFlap();
    }

    // Bắt đầu / Chơi lại game
    function startGame() {
        clearInterval(the_game);

        game_over = false;
        game_started = true;
        is_paused = false;
        score_updated = false;
        has_shield = false;
        is_invincible = false;
        shield_active_on_screen = false;

        current_score = 0;
        current_level = 1;
        current_interval = 40;
        bird_y = playable_height * 0.42;
        bird_velocity = 0;
        pole_right = pole_initial_position;
        last_top_height = 120;

        $score.text(current_score);
        $level.text(current_level);
        $intervalInfo.text("(" + current_interval + "ms)");
        $container.removeClass("theme-lv2 theme-lv3 theme-lv4").addClass("theme-lv1");

        $bird.removeClass("has-shield invincible").css({
            top: bird_y + "px",
            transform: "rotate(0deg)"
        });
        $shieldBadge.addClass("hidden");
        $shieldItem.addClass("hidden");
        $pole.css("right", pole_right + "px");
        randomizePoles();

        $playBtn.hide();
        $overlay.addClass("hidden");
        $pauseOverlay.addClass("hidden");
        $pauseBtn.prop("disabled", false).text("⏸ Tạm dừng");

        the_game = setInterval(gameLoop, current_interval);
    }

    // Tạm dừng / Tiếp tục
    function togglePause() {
        if (!game_started || game_over) return;
        is_paused = !is_paused;
        if (is_paused) {
            $pauseOverlay.removeClass("hidden");
            $pauseBtn.text("▶ Tiếp tục");
        } else {
            $pauseOverlay.addClass("hidden");
            $pauseBtn.text("⏸ Tạm dừng");
        }
    }

    // Dừng game
    function stopGame(isVictory) {
        clearInterval(the_game);
        game_over = true;
        game_started = false;
        is_paused = false;
        $pauseBtn.prop("disabled", true).text("⏸ Tạm dừng");

        $overlayCard.removeClass("victory gameover");
        $overlayBest.text(best_score);

        if (isVictory) {
            $overlayCard.addClass("victory");
            $overlayTitle.text("CHIẾN THẮNG!");
            $overlayMessage.text(
                "Xuất sắc! Bạn đã đạt " + current_score + " điểm và chinh phục toàn bộ 4 Level!"
            );
        } else {
            $overlayCard.addClass("gameover");
            $overlayTitle.text("Game Over!");
            $overlayMessage.text(
                "Bạn đạt được " + current_score + " điểm tại Level " + current_level + "."
            );
        }

        $overlay.removeClass("hidden");
    }

    // Kiểm tra va chạm có dung sai thân thiện
    function collision($div1, $div2, padding) {
        var pad = padding || 6;
        var x1 = $div1.offset().left + pad;
        var y1 = $div1.offset().top + pad;
        var h1 = $div1.outerHeight(true) - pad * 2;
        var w1 = $div1.outerWidth(true) - pad * 2;
        var b1 = y1 + h1;
        var r1 = x1 + w1;

        var x2 = $div2.offset().left;
        var y2 = $div2.offset().top;
        var h2 = $div2.outerHeight(true);
        var w2 = $div2.outerWidth(true);
        var b2 = y2 + h2;
        var r2 = x2 + w2;

        return !(b1 < y2 || y1 > b2 || r1 < x2 || x1 > r2);
    }

    // Điều khiển bằng phím ArrowDown (keydown thay thế hoàn toàn mousedown)
    $(document).on("keydown", function (e) {
        if (e.key === "ArrowDown" || e.keyCode === 40) {
            e.preventDefault();
            if (!e.repeat) {
                flap();
            }
        } else if (e.key === "p" || e.key === "P") {
            togglePause();
        }
    });

    // Bật / tắt âm thanh
    $soundBtn.on("click", function () {
        sound_enabled = !sound_enabled;
        $soundBtn.text(sound_enabled ? "🔊 Âm thanh" : "🔇 Tắt tiếng");
    });

    // Nút điều khiển
    $playBtn.on("click", startGame);
    $restartBtn.on("click", startGame);
    $pauseBtn.on("click", togglePause);
    $resumeBtn.on("click", togglePause);
});
