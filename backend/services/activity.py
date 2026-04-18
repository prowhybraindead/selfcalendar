from supabase_client import supabase_admin


def log_activity(user_id: str, action_type: str, entity_type: str, entity_id: str | None, description: str) -> None:
    supabase_admin.table('activity_log').insert(
        {
            'user_id': user_id,
            'action_type': action_type,
            'entity_type': entity_type,
            'entity_id': entity_id,
            'description': description,
        }
    ).execute()
