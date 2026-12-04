---
name: submit
description: Gửi công việc FUDII để review - kiểm tra trước khi gửi (nhánh, xung đột, secrets, phạm vi, rủi ro), chạy kiểm thử phù hợp, commit, push nhánh nhiệm vụ, tạo Pull Request đúng mẫu và yêu cầu review; và xử lý góp ý của reviewer trên cùng PR.
when_to_use: "Ví dụ: 'Kiểm tra và gửi công việc của tôi để review', 'Gửi lên GitHub', 'Tạo PR', 'Reviewer yêu cầu sửa, xử lý giúp tôi', 'Xử lý góp ý PR #51'."
argument-hint: "[số PR khi xử lý góp ý]"
---

# Submit — gửi review & xử lý góp ý

## A. Gửi công việc
1. **Kiểm tra**: `node scripts/development/fcdf.mjs precheck`.
   - ❌ FAIL → dừng, giải thích bằng lời thường, sửa (secrets: gỡ khỏi file, dùng biến môi trường; xung đột: cập nhật nhánh và giải quyết từng chỗ, **không** chọn hết một phía — hỏi người dùng khi hai bên đều có ý nghĩa nghiệp vụ; nhánh `main`: tạo nhánh nhiệm vụ bằng `start`).
   - ⚠ Phạm vi: file ngoài nhiệm vụ → không commit chung; giữ nguyên thay đổi đó và báo người dùng.
   - ⚠ Cập nhật: `git fetch origin` rồi `git merge origin/main` (không rebase nhánh đã push), chạy lại precheck.
   - ⚠ Rủi ro cao → PR phải ghi rõ trong "Security Considerations" và cần Technical Lead duyệt.
2. **Kiểm thử** theo mức ảnh hưởng (agent `fudii-qa`): ghi PASS/FAIL/SKIPPED/NOT RUN + bằng chứng. Thay đổi giao diện: ảnh chụp trước/sau.
3. **Xác nhận** với người dùng một lần (tóm tắt thay đổi + kết quả kiểm thử) — bỏ qua nếu họ đã yêu cầu "gửi" rõ ràng.
4. **Commit**: chỉ thêm file thuộc nhiệm vụ (`git add <file...>`, không `git add -A` mù quáng). Message: `<loại>(#<số>): <mô tả ngắn tiếng Việt>`, loại ∈ feat|fix|ui|docs|chore.
5. **Push**: `git push -u origin <nhánh-hiện-tại>` (guard sẽ chặn nếu nhánh được bảo vệ hoặc có secret).
6. **PR**: điền `.github/pull_request_template.md` vào file tạm rồi
   `gh pr create --base main --title "<loại>(#<số>): <mô tả>" --body-file <file>`
   - "Related Issue": `Closes #<số>` nếu PR hoàn thành toàn bộ tiêu chí nghiệm thu; ngược lại `Refs #<số>`.
   - Không tự thêm reviewer ngoài CODEOWNERS, trừ khi người dùng nhờ ai đó: `gh pr edit <pr> --add-reviewer <login>`.
7. Báo người dùng: link PR, ai sẽ review, bước tiếp theo. GitHub Actions tự chuyển issue sang In Review.

## B. Xử lý góp ý review
1. `gh pr view <pr> --comments` và `gh api repos/{owner}/{repo}/pulls/<pr>/comments` (bình luận theo dòng).
2. Giải thích từng góp ý bằng tiếng Việt cho người dùng; đánh giá kỹ thuật theo `superpowers:receiving-code-review` (góp ý sai/không rõ → hỏi lại reviewer qua comment, không làm theo mù quáng).
3. Sửa trên **cùng nhánh** của PR (không tạo PR mới) → kiểm thử lại → commit `fix(#<số>): theo góp ý review` → push.
4. Trả lời từng góp ý (đã sửa ở commit nào / lý do giữ nguyên): `fcdf.mjs comment <pr> --pr --body-file <file>`.
5. Yêu cầu review lại: `gh pr edit <pr> --add-reviewer <reviewer>`.

## Tuyệt đối không
Merge PR, approve PR (kể cả của mình), force push, push vào `main`, tắt/bypass CI, sửa CODEOWNERS/branch protection để PR qua được, báo Done trước khi PR được merge.
