CREATE OR REPLACE FUNCTION public.capture_order_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE content jsonb; carriers jsonb; carrier jsonb;
BEGIN
SELECT site_content INTO content FROM public.store_settings WHERE id=true FOR SHARE;
IF NEW.delivery_mode NOT IN ('office','home') OR length(NEW.delivery_notes)>500 THEN RAISE EXCEPTION 'DELIVERY_INVALID'; END IF;
IF NEW.delivery_mode='home' AND coalesce(content->'delivery'->>'homeEnabled','true')='false' THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
carriers := coalesce(content->'delivery'->'carriers','[{"id":"zoom","name":"ZOOM","enabled":true,"trackingUrl":"https://zoom.red/tracking-de-envios-personas/","trackingLabel":"Rastrear envío ZOOM"},{"id":"mrw","name":"MRW","enabled":true},{"id":"tealca","name":"Tealca","enabled":true},{"id":"domesa","name":"Domesa","enabled":true}]'::jsonb);
SELECT c INTO carrier FROM jsonb_array_elements(carriers) c WHERE c->>'id'=NEW.carrier_id AND coalesce(c->>'enabled','true')='true' LIMIT 1;
IF carrier IS NULL THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
IF NEW.delivery_mode='home' THEN NEW.zoom_office := '';
ELSIF length(trim(NEW.zoom_office))<2 THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
NEW.carrier_name := carrier->>'name';
NEW.carrier_tracking_url := coalesce(carrier->>'trackingUrl','');
NEW.carrier_tracking_label := coalesce(nullif(carrier->>'trackingLabel',''),'Rastrear envío ' || NEW.carrier_name);
RETURN NEW;
END $$;