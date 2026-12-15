// Bài 2: jQuery - Đọc danh sách bài tập, bài nộp thứ 5 và chủ đề + deadline trên LMS

$(document).ready(function () {
    // ---------------------------------------------------------
    // 0. Hiển thị tất cả các bài tập trên LMS (theo mẫu đề bài)
    // ---------------------------------------------------------
    console.log("=== DANH SÁCH TẤT CẢ CÁC BÀI TẬP TRÊN LMS ===");
    var allAssignments = [];

    $(".modtype_assign").each(function (index, value) {
        $(value).find(".instancename").each(function (index_Instancename, value_Instancename) {
            // Lấy tên bài tập (loại bỏ text ẩn .accesshide nếu có trên Moodle LMS)
            var assignName = $(value_Instancename).clone().children(".accesshide").remove().end().text().trim();
            console.log((index + 1) + ". " + assignName);
            allAssignments.push(assignName);
        });
    });

    // Hiển thị danh sách tất cả bài tập ra giao diện
    var $allAssignList = $("#ketqua-tat-ca-bai-tap");
    $allAssignList.empty();
    $.each(allAssignments, function (i, name) {
        $allAssignList.append("<li>" + name + "</li>");
    });

    // ---------------------------------------------------------
    // 1. Yêu cầu 1: In ra bài nộp thứ 5 trên trang LMS của môn học
    // ---------------------------------------------------------
    console.log("\n=== YÊU CẦU 1: BÀI NỘP THỨ 5 TRÊN TRANG LMS ===");
    var $fifthAssign = $(".modtype_assign").eq(4); // Chỉ số bắt đầu từ 0 -> bài thứ 5 có index = 4

    if ($fifthAssign.length > 0) {
        var fifthName = $fifthAssign
            .find(".instancename")
            .first()
            .clone()
            .children(".accesshide")
            .remove()
            .end()
            .text()
            .trim();

        var fifthDeadline = $fifthAssign.find(".assign-deadline").text().trim() || "Không có thông tin deadline";
        var fifthMessage = 'Bài nộp thứ 5: "' + fifthName + '" (' + fifthDeadline + ")";

        console.log(fifthMessage);
        $("#ketqua-bai-nop-thu-5").html(
            "<strong>" + fifthName + "</strong> <span class=\"label label-warning\">" + fifthDeadline + "</span>"
        );
    } else {
        console.log("Không tìm thấy bài nộp thứ 5 (số lượng bài nộp ít hơn 5).");
        $("#ketqua-bai-nop-thu-5").text("Không tìm thấy bài nộp thứ 5 (số lượng bài nộp ít hơn 5).");
    }

    // ---------------------------------------------------------
    // 2. Yêu cầu 2: Hiển thị tất cả các chủ đề của môn học,
    //    cho biết có bài tập hay không và ngày deadline
    // ---------------------------------------------------------
    console.log("\n=== YÊU CẦU 2: DANH SÁCH CHỦ ĐỀ, BÀI TẬP VÀ DEADLINE ===");
    var $topicResultBody = $("#ketqua-chu-de");
    $topicResultBody.empty();

    $("li.section.main").each(function (topicIndex, sectionEl) {
        var topicName = $(sectionEl).find(".sectionname").first().text().trim();
        var $assignsInTopic = $(sectionEl).find(".modtype_assign");

        if ($assignsInTopic.length === 0) {
            var noAssignText = 'Chủ đề "' + topicName + '" không có bài tập';
            console.log((topicIndex + 1) + ". " + noAssignText);

            $topicResultBody.append(
                "<tr>" +
                    "<td>" + (topicIndex + 1) + "</td>" +
                    "<td><strong>" + topicName + "</strong></td>" +
                    '<td><span class="label label-default">Không có bài tập</span></td>' +
                    "<td>—</td>" +
                    "<td>—</td>" +
                "</tr>"
            );
        } else {
            $assignsInTopic.each(function (aIndex, assignEl) {
                var assignName = $(assignEl)
                    .find(".instancename")
                    .first()
                    .clone()
                    .children(".accesshide")
                    .remove()
                    .end()
                    .text()
                    .trim();

                var deadline = $(assignEl).find(".assign-deadline").text().trim() || "Chưa thiết lập deadline";

                console.log(
                    (topicIndex + 1) +
                    '. Chủ đề "' + topicName +
                    '" có bài tập: "' + assignName +
                    '" - Deadline: ' + deadline
                );

                $topicResultBody.append(
                    "<tr>" +
                        "<td>" + (aIndex === 0 ? (topicIndex + 1) : "") + "</td>" +
                        "<td>" + (aIndex === 0 ? "<strong>" + topicName + "</strong>" : "") + "</td>" +
                        '<td><span class="label label-success">Có bài tập</span></td>' +
                        "<td>" + assignName + "</td>" +
                        '<td><span class="text-danger"><strong>' + deadline + "</strong></span></td>" +
                    "</tr>"
                );
            });
        }
    });
});
