-- 사진 올리기: 저장소는 올릴 때 내 폴더의 파일을 읽을 수 있어야 해요 (덮어쓰기 확인, 목록, 지우기)
create policy "photos select own" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
